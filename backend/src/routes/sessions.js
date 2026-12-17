const router = require('express').Router();
const { Session, Space } = require('../models');
const { HttpError, wrap, auth, validId } = require('../middleware');

const populate = (q) =>
  q.populate('space', 'name building floor').populate('createdBy', 'name').populate('participants', 'name');

// Sessões futuras (ou a decorrer), filtráveis por espaço
router.get(
  '/',
  wrap(async (req, res) => {
    const filter = { endTime: { $gt: new Date() } };
    if (req.query.space) filter.space = req.query.space;
    if (req.query.subject) filter.subject = { $regex: String(req.query.subject).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    res.json(await populate(Session.find(filter).sort({ startTime: 1 })));
  })
);

router.get(
  '/:id',
  validId(),
  wrap(async (req, res) => {
    const s = await populate(Session.findById(req.params.id));
    if (!s) throw new HttpError(404, 'Sessão não encontrada.');
    res.json(s);
  })
);

router.post(
  '/',
  auth,
  wrap(async (req, res) => {
    const { space, title, subject, description, startTime, endTime, maxParticipants } = req.body;
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (isNaN(start) || isNaN(end)) throw new HttpError(400, 'startTime e endTime têm de ser datas válidas (ISO 8601).');
    if (end <= start) throw new HttpError(400, 'endTime tem de ser posterior a startTime.');
    if (end <= new Date()) throw new HttpError(400, 'A sessão tem de terminar no futuro.');
    if (!(await Space.exists({ _id: space }))) throw new HttpError(404, 'Espaço não encontrado.');

    const session = await Session.create({
      space, title, subject, description,
      startTime: start, endTime: end, maxParticipants,
      createdBy: req.user.id,
      participants: [req.user.id],
    });
    res.status(201).json(await populate(Session.findById(session._id)));
  })
);

// Entrar (atómico: respeita a lotação mesmo com pedidos simultâneos)
router.post(
  '/:id/join',
  auth,
  validId(),
  wrap(async (req, res) => {
    const updated = await Session.findOneAndUpdate(
      {
        _id: req.params.id,
        endTime: { $gt: new Date() },
        participants: { $ne: req.user.id },
        $expr: { $lt: [{ $size: '$participants' }, '$maxParticipants'] },
      },
      { $addToSet: { participants: req.user.id } },
      { new: true }
    );
    if (!updated) {
      const s = await Session.findById(req.params.id);
      if (!s) throw new HttpError(404, 'Sessão não encontrada.');
      if (s.endTime <= new Date()) throw new HttpError(400, 'A sessão já terminou.');
      if (s.participants.some((p) => p.equals(req.user.id))) throw new HttpError(409, 'Já estás inscrito nesta sessão.');
      throw new HttpError(409, 'A sessão está cheia.');
    }
    res.json(await populate(Session.findById(updated._id)));
  })
);

router.post(
  '/:id/leave',
  auth,
  validId(),
  wrap(async (req, res) => {
    const s = await Session.findById(req.params.id);
    if (!s) throw new HttpError(404, 'Sessão não encontrada.');
    if (s.createdBy.equals(req.user.id)) throw new HttpError(400, 'O criador não pode sair; apaga a sessão.');
    s.participants.pull(req.user.id);
    await s.save();
    res.json(await populate(Session.findById(s._id)));
  })
);

router.delete(
  '/:id',
  auth,
  validId(),
  wrap(async (req, res) => {
    const s = await Session.findById(req.params.id);
    if (!s) throw new HttpError(404, 'Sessão não encontrada.');
    if (!s.createdBy.equals(req.user.id) && req.user.role !== 'admin') {
      throw new HttpError(403, 'Só o criador pode apagar a sessão.');
    }
    await s.deleteOne();
    res.status(204).end();
  })
);

module.exports = router;
