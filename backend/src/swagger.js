const id = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const bearer = [{ bearerAuth: [] }];
const json = (ref) => ({ content: { 'application/json': { schema: { $ref: `#/components/schemas/${ref}` } } } });
const arr = (ref) => ({ content: { 'application/json': { schema: { type: 'array', items: { $ref: `#/components/schemas/${ref}` } } } } });
const body = (ref) => ({ required: true, ...json(ref) });

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'SalaLivre ESTG API',
    version: '1.0.0',
    description: 'API colaborativa para consultar e atualizar a disponibilidade dos espaços de estudo da ESTG/IPVC.',
  },
  tags: [{ name: 'Auth' }, { name: 'Espaços' }, { name: 'Reportes' }, { name: 'Sessões de estudo' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Register: { type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string', minLength: 8 } } },
      Login: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string' }, password: { type: 'string' } } },
      Space: {
        type: 'object',
        properties: {
          _id: { type: 'string' }, name: { type: 'string' }, building: { type: 'string' }, floor: { type: 'integer' },
          type: { type: 'string', enum: ['sala', 'biblioteca', 'laboratorio', 'zona-comum'] },
          capacity: { type: 'integer' },
          noiseLevel: { type: 'string', enum: ['silencioso', 'moderado', 'ruidoso'] },
          hasOutlets: { type: 'boolean' },
          suitableFor: { type: 'array', items: { type: 'string', enum: ['individual', 'grupo'] } },
          status: { type: 'string', enum: ['livre', 'parcialmente-ocupada', 'cheia', 'desconhecido'] },
          statusUpdatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ReportInput: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['livre', 'parcialmente-ocupada', 'cheia'] } } },
      Report: { type: 'object', properties: { _id: { type: 'string' }, space: { type: 'string' }, status: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } } },
      Session: {
        type: 'object',
        required: ['space', 'title', 'startTime', 'endTime'],
        properties: {
          _id: { type: 'string' }, space: { type: 'string' }, title: { type: 'string' }, subject: { type: 'string' },
          description: { type: 'string' }, startTime: { type: 'string', format: 'date-time' },
          endTime: { type: 'string', format: 'date-time' }, maxParticipants: { type: 'integer', default: 6 },
        },
      },
    },
  },
  paths: {
    '/api/auth/register': { post: { tags: ['Auth'], summary: 'Criar conta', requestBody: body('Register'), responses: { 201: { description: 'Conta criada + token JWT' }, 400: { description: 'Dados inválidos' }, 409: { description: 'Email já registado' } } } },
    '/api/auth/login': { post: { tags: ['Auth'], summary: 'Iniciar sessão', requestBody: body('Login'), responses: { 200: { description: 'Token JWT' }, 401: { description: 'Credenciais inválidas' } } } },
    '/api/auth/me': { get: { tags: ['Auth'], summary: 'Utilizador autenticado', security: bearer, responses: { 200: { description: 'OK' } } } },

    '/api/spaces': {
      get: {
        tags: ['Espaços'], summary: 'Listar espaços (com estado atual e filtros)',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Pesquisa por nome' },
          { name: 'building', in: 'query', schema: { type: 'string' } },
          { name: 'type', in: 'query', schema: { type: 'string' } },
          { name: 'noiseLevel', in: 'query', schema: { type: 'string', enum: ['silencioso', 'moderado', 'ruidoso'] } },
          { name: 'hasOutlets', in: 'query', schema: { type: 'boolean' } },
          { name: 'suitableFor', in: 'query', schema: { type: 'string', enum: ['individual', 'grupo'] } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['livre', 'parcialmente-ocupada', 'cheia', 'desconhecido'] } },
        ],
        responses: { 200: { description: 'Lista de espaços', ...arr('Space') } },
      },
      post: { tags: ['Espaços'], summary: 'Criar espaço (admin)', security: bearer, requestBody: body('Space'), responses: { 201: { description: 'Criado', ...json('Space') }, 403: { description: 'Sem permissões' } } },
    },
    '/api/spaces/{id}': {
      get: { tags: ['Espaços'], summary: 'Detalhe de um espaço', parameters: [id], responses: { 200: { description: 'OK', ...json('Space') }, 404: { description: 'Não encontrado' } } },
      put: { tags: ['Espaços'], summary: 'Atualizar espaço (admin)', security: bearer, parameters: [id], requestBody: body('Space'), responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Espaços'], summary: 'Apagar espaço (admin)', security: bearer, parameters: [id], responses: { 204: { description: 'Apagado' } } },
    },
    '/api/spaces/{id}/reports': {
      post: { tags: ['Reportes'], summary: 'Reportar estado atual do espaço', security: bearer, parameters: [id], requestBody: body('ReportInput'), responses: { 201: { description: 'Reporte registado' }, 429: { description: 'Demasiados reportes' } } },
      get: { tags: ['Reportes'], summary: 'Últimos reportes do espaço', parameters: [id, { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } }], responses: { 200: { description: 'OK', ...arr('Report') } } },
    },
    '/api/spaces/{id}/occupancy-history': {
      get: {
        tags: ['Reportes'], summary: 'Histórico de ocupação por dia da semana e hora',
        description: 'Ocupação média (0-100%) calculada a partir dos reportes. dayOfWeek: 1=domingo ... 7=sábado.',
        parameters: [id, { name: 'days', in: 'query', schema: { type: 'integer', default: 30, maximum: 180 } }],
        responses: { 200: { description: 'OK' } },
      },
    },

    '/api/sessions': {
      get: { tags: ['Sessões de estudo'], summary: 'Listar sessões futuras', parameters: [{ name: 'space', in: 'query', schema: { type: 'string' } }, { name: 'subject', in: 'query', schema: { type: 'string' } }], responses: { 200: { description: 'OK', ...arr('Session') } } },
      post: { tags: ['Sessões de estudo'], summary: 'Criar sessão de estudo', security: bearer, requestBody: body('Session'), responses: { 201: { description: 'Criada' } } },
    },
    '/api/sessions/{id}': {
      get: { tags: ['Sessões de estudo'], summary: 'Detalhe da sessão', parameters: [id], responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Sessões de estudo'], summary: 'Apagar sessão (criador/admin)', security: bearer, parameters: [id], responses: { 204: { description: 'Apagada' } } },
    },
    '/api/sessions/{id}/join': { post: { tags: ['Sessões de estudo'], summary: 'Entrar na sessão', security: bearer, parameters: [id], responses: { 200: { description: 'OK' }, 409: { description: 'Cheia ou já inscrito' } } } },
    '/api/sessions/{id}/leave': { post: { tags: ['Sessões de estudo'], summary: 'Sair da sessão', security: bearer, parameters: [id], responses: { 200: { description: 'OK' } } } },
  },
};
