const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const { notFound, errorHandler } = require('./middleware');

const app = express();

app.use(helmet({ contentSecurityPolicy: false })); // CSP desligada para o Swagger UI funcionar
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => res.json({ name: 'SalaLivre ESTG API', docs: '/docs' }));
app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/spaces', require('./routes/spaces'));
app.use('/api/sessions', require('./routes/sessions'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
