const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Evita ter try/catch em todas as rotas async
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function auth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, 'Autenticação necessária.'));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(new HttpError(401, 'Token inválido ou expirado.'));
  }
}

function adminOnly(req, _res, next) {
  if (req.user?.role !== 'admin') return next(new HttpError(403, 'Acesso reservado a administradores.'));
  next();
}

function validId(param = 'id') {
  return (req, _res, next) =>
    mongoose.isValidObjectId(req.params[param]) ? next() : next(new HttpError(400, 'ID inválido.'));
}

function notFound(_req, _res, next) {
  next(new HttpError(404, 'Rota não encontrada.'));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join('; ') });
  }
  if (err.code === 11000) return res.status(409).json({ error: 'Registo duplicado.' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Erro interno do servidor.' : err.message });
}

module.exports = { HttpError, wrap, auth, adminOnly, validId, notFound, errorHandler };
