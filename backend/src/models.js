const mongoose = require('mongoose');
const { Schema } = mongoose;

const STATUSES = ['livre', 'parcialmente-ocupada', 'cheia'];

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
  },
  { timestamps: true, collection: 'utilizadores' }
);

const spaceSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    building: { type: String, trim: true },
    floor: { type: Number },
    type: {
      type: String,
      enum: ['sala', 'biblioteca', 'laboratorio', 'zona-comum'],
      default: 'sala',
    },
    capacity: { type: Number, min: 1 },
    noiseLevel: { type: String, enum: ['silencioso', 'moderado', 'ruidoso'], default: 'moderado' },
    hasOutlets: { type: Boolean, default: false },
    suitableFor: { type: [String], enum: ['individual', 'grupo'], default: ['individual'] },
    // Último estado reportado pela comunidade
    status: { type: String, enum: STATUSES },
    statusUpdatedAt: { type: Date },
  },
  { timestamps: true, collection: 'espacos' }
);

// Cada reporte alimenta o estado atual e o histórico de ocupação
const reportSchema = new Schema(
  {
    space: { type: Schema.Types.ObjectId, ref: 'Space', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: STATUSES, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
reportSchema.index({ space: 1, createdAt: -1 });

const sessionSchema = new Schema(
  {
    space: { type: Schema.Types.ObjectId, ref: 'Space', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    subject: { type: String, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 500 },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    maxParticipants: { type: Number, min: 2, default: 6 },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = {
  STATUSES,
  User: mongoose.model('User', userSchema),
  Space: mongoose.model('Space', spaceSchema),
  Report: mongoose.model('Report', reportSchema),
  Session: mongoose.model('Session', sessionSchema),
};
