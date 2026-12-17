// Dados de exemplo para testar. Ajusta os espaços aos reais da ESTG.
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Space } = require('./models');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@salalivre.local';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin12345';
  if (!(await User.exists({ email: adminEmail }))) {
    await User.create({ name: 'Admin', email: adminEmail, passwordHash: await bcrypt.hash(adminPass, 10), role: 'admin' });
    console.log(`Admin criado: ${adminEmail} / ${adminPass}  (muda a password!)`);
  }

  if ((await Space.countDocuments()) === 0) {
    await Space.insertMany([
      { name: 'Biblioteca - Zona silenciosa', building: 'Biblioteca', floor: 0, type: 'biblioteca', capacity: 40, noiseLevel: 'silencioso', hasOutlets: true, suitableFor: ['individual'] },
      { name: 'Biblioteca - Salas de grupo', building: 'Biblioteca', floor: 1, type: 'biblioteca', capacity: 20, noiseLevel: 'moderado', hasOutlets: true, suitableFor: ['grupo'] },
      { name: 'Sala A.2.1', building: 'Edifício A', floor: 2, type: 'sala', capacity: 30, noiseLevel: 'moderado', hasOutlets: true, suitableFor: ['individual', 'grupo'] },
      { name: 'Zona comum - Átrio', building: 'Edifício A', floor: 0, type: 'zona-comum', capacity: 25, noiseLevel: 'ruidoso', hasOutlets: false, suitableFor: ['grupo'] },
    ]);
    console.log('Espaços de exemplo criados.');
  }
  await mongoose.disconnect();
})();
