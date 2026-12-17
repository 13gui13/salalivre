const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { HttpError, wrap, auth } = require('../middleware');

const sign = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post(
  '/register',
  wrap(async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) throw new HttpError(400, 'name, email e password são obrigatórios.');
    if (password.length < 8) throw new HttpError(400, 'A password deve ter pelo menos 8 caracteres.');

    const domain = (process.env.ALLOWED_EMAIL_DOMAIN || '').trim().toLowerCase();
    if (domain && !email.toLowerCase().endsWith('@' + domain)) {
      throw new HttpError(400, `Só são aceites emails @${domain}.`);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash }); // role nunca vem do body
    res.status(201).json({
      token: sign(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  })
);

router.post(
  '/login',
  wrap(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) throw new HttpError(400, 'email e password são obrigatórios.');
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    const ok = user && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) throw new HttpError(401, 'Credenciais inválidas.');
    res.json({
      token: sign(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  })
);

router.get(
  '/me',
  auth,
  wrap(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) throw new HttpError(404, 'Utilizador não encontrado.');
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  })
);

module.exports = router;
