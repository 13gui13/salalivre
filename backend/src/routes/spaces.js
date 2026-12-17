const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { Space, Report, STATUSES } = require('../models');
const { HttpError, wrap, auth, adminOnly, validId } = require('../middleware');

const ttlMs = () => (Number(process.env.STATUS_TTL_MIN) || 60) * 60 * 1000;

// Um reporte antigo deixa de ser fiável -> "desconhecido"
function present(space) {
  const obj = space.toJSON();
  const fresh = space.statusUpdatedAt && Date.now() - space.statusUpdatedAt.getTime() < ttlMs();
  obj.status = fresh && space.status ? space.status : 'desconhecido';
  return obj;
}

const SPACE_FIELDS = ['name', 'building', 'floor', 'type', 'capacity', 'noiseLevel', 'hasOutlets', 'suitableFor'];
const pick = (body) => Object.fromEntries(SPACE_FIELDS.filter((k) => k in body).map((k) => [k, body[k]]));

// ---------- Espaços ----------
router.get(
  '/',
  wrap(async (req, res) => {
    const { q, building, type, noiseLevel, hasOutlets, suitableFor, status } = req.query;
    const filter = {};
    if (q) filter.name = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (building) filter.building = building;
    if (type) filter.type = type;
    if (noiseLevel) filter.noiseLevel = noiseLevel;
    if (hasOutlets !== undefined) filter.hasOutlets = hasOutlets === 'true';
    if (suitableFor) filter.suitableFor = suitableFor;

    let spaces = (await Space.find(filter).sort({ building: 1, name: 1 })).map(present);
    if (status) spaces = spaces.filter((s) => s.status === status); // estado é calculado
    res.json(spaces);
  })
);

router.get(
  '/:id',
  validId(),
  wrap(async (req, res) => {
    const space = await Space.findById(req.params.id);
    if (!space) throw new HttpError(404, 'Espaço não encontrado.');
    res.json(present(space));
  })
);

router.post(
  '/',
  auth,
  adminOnly,
  wrap(async (req, res) => {
    const space = await Space.create(pick(req.body));
    res.status(201).json(present(space));
  })
);

router.put(
  '/:id',
  auth,
  adminOnly,
  validId(),
  wrap(async (req, res) => {
    const space = await Space.findByIdAndUpdate(req.params.id, pick(req.body), {
      new: true,
      runValidators: true,
    });
    if (!space) throw new HttpError(404, 'Espaço não encontrado.');
    res.json(present(space));
  })
);

router.delete(
  '/:id',
  auth,
  adminOnly,
  validId(),
  wrap(async (req, res) => {
    const space = await Space.findByIdAndDelete(req.params.id);
    if (!space) throw new HttpError(404, 'Espaço não encontrado.');
    await Report.deleteMany({ space: space._id });
    res.status(204).end();
  })
);

// ---------- Reportes (informação colaborativa) ----------
const reportLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados reportes. Tenta novamente daqui a pouco.' },
});

router.post(
  '/:id/reports',
  auth,
  reportLimiter,
  validId(),
  wrap(async (req, res) => {
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      throw new HttpError(400, `status deve ser um de: ${STATUSES.join(', ')}.`);
    }
    const space = await Space.findById(req.params.id);
    if (!space) throw new HttpError(404, 'Espaço não encontrado.');

    // Anti-spam: 1 reporte por utilizador/espaço a cada 2 minutos
    const recent = await Report.findOne({
      space: space._id,
      user: req.user.id,
      createdAt: { $gt: new Date(Date.now() - 2 * 60 * 1000) },
    });
    if (recent) throw new HttpError(429, 'Já reportaste este espaço há menos de 2 minutos.');

    const report = await Report.create({ space: space._id, user: req.user.id, status });
    space.status = status;
    space.statusUpdatedAt = report.createdAt;
    await space.save();

    res.status(201).json({ report, space: present(space) });
  })
);

router.get(
  '/:id/reports',
  validId(),
  wrap(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const reports = await Report.find({ space: req.params.id }).sort({ createdAt: -1 }).limit(limit);
    res.json(reports); // sem dados do utilizador por privacidade
  })
);

// ---------- Histórico de ocupação ----------
// Ocupação média (0-100%) por dia da semana e hora, com base nos reportes
router.get(
  '/:id/occupancy-history',
  validId(),
  wrap(async (req, res) => {
    const days = Math.min(Number(req.query.days) || 30, 180);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const tz = 'Europe/Lisbon';

    const rows = await Report.aggregate([
      { $match: { space: new (require('mongoose').Types.ObjectId)(req.params.id), createdAt: { $gte: since } } },
      {
        $project: {
          dayOfWeek: { $dayOfWeek: { date: '$createdAt', timezone: tz } }, // 1=domingo ... 7=sábado
          hour: { $hour: { date: '$createdAt', timezone: tz } },
          level: {
            $switch: {
              branches: [
                { case: { $eq: ['$status', 'livre'] }, then: 0 },
                { case: { $eq: ['$status', 'parcialmente-ocupada'] }, then: 50 },
              ],
              default: 100,
            },
          },
        },
      },
      {
        $group: {
          _id: { dayOfWeek: '$dayOfWeek', hour: '$hour' },
          avgOccupancy: { $avg: '$level' },
          samples: { $sum: 1 },
        },
      },
      { $sort: { '_id.dayOfWeek': 1, '_id.hour': 1 } },
    ]);

    res.json({
      days,
      timezone: tz,
      data: rows.map((r) => ({
        dayOfWeek: r._id.dayOfWeek,
        hour: r._id.hour,
        avgOccupancy: Math.round(r.avgOccupancy),
        samples: r.samples,
      })),
    });
  })
);

module.exports = router;
