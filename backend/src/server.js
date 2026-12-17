require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

const { MONGODB_URI, JWT_SECRET, PORT = 3000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Faltam variáveis de ambiente: MONGODB_URI e JWT_SECRET são obrigatórias.');
  process.exit(1);
}

mongoose
  .connect(MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log(`SalaLivre API a correr na porta ${PORT} (docs em /docs)`)))
  .catch((err) => {
    console.error('Falha ao ligar ao MongoDB:', err.message);
    process.exit(1);
  });
