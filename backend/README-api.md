# SalaLivre ESTG — API

API REST (Node.js + Express + MongoDB) para consultar e atualizar, de forma colaborativa, a disponibilidade dos espaços de estudo da ESTG/IPVC.

## Arrancar

```bash
npm install
npm run seed             # (opcional) admin + espaços de exemplo
npm run dev              # http://localhost:3000  ->  docs em /docs
```

## Funcionalidades (ligadas ao projeto)

| Necessidade | Endpoint |
|---|---|
| Ver espaços livres/ocupados + filtros (ruído, tomadas, individual/grupo) | `GET /api/spaces?noiseLevel=silencioso&hasOutlets=true&suitableFor=grupo&status=livre` |
| Utilizadores atualizam o estado | `POST /api/spaces/:id/reports` `{ "status": "livre" \| "parcialmente-ocupada" \| "cheia" }` |
| Histórico de ocupação (horas de maior afluência) | `GET /api/spaces/:id/occupancy-history?days=30` |
| Criar/juntar-se a sessões de estudo | `POST /api/sessions`, `POST /api/sessions/:id/join` |
| Gestão dos espaços (serviços/biblioteca) | `POST/PUT/DELETE /api/spaces` (admin) |

## Decisões de design

- **Estado "desconhecido":** um reporte com mais de `STATUS_TTL_MIN` minutos (60 por defeito) deixa de contar, para não mostrar informação desatualizada.
- **Anti-spam:** 1 reporte por utilizador/espaço a cada 2 min + rate limit; é preciso conta para reportar.
- **Privacidade:** os reportes públicos não expõem quem os fez.
- **Registo:** define `ALLOWED_EMAIL_DOMAIN` (ex.: `ipvc.pt`) para limitar a contas institucionais. O papel `admin` nunca pode ser pedido no registo — só via seed/base de dados.
- **Lotação das sessões** é verificada de forma atómica no MongoDB.

## Deploy (Render)

Build: `npm install` · Start: `npm start` · variáveis: `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN` (URL do front-end), opcionalmente `ALLOWED_EMAIL_DOMAIN`.
No Atlas, em Network Access, permite o IP do Render (ou `0.0.0.0/0` em fase de testes).

## Exemplo rápido

```bash
curl -X POST localhost:3000/api/auth/register -H 'Content-Type: application/json' \
  -d '{"name":"Gui","email":"gui@exemplo.pt","password":"12345678"}'
# usar o token devolvido:
curl -X POST localhost:3000/api/spaces/<ID>/reports -H "Authorization: Bearer <TOKEN>" \
  -H 'Content-Type: application/json' -d '{"status":"livre"}'
```
