# SalaLivre ESTG

Aplicação web colaborativa para consultar e atualizar, em tempo real, a disponibilidade dos espaços de estudo da ESTG/IPVC.

## Grupo
- **Grupo:** [G30]
- **Representante:** [Guilherme Barbosa]
- **Elementos:** [Guilherme Barbosa], [Guilherme Teixeira]

## Testar o protótipo
- **Aplicação:** [https://salalivre-1.onrender.com]
- **Documentação da API (Swagger):** [https://salalivre.onrender.com/docs]



**Conta de demonstração**
- Email: `[admin@salalivre.local]`
- Password: `[admin12345]`

Também é possível criar uma conta nova no separador "Entrar".

## Como utilizar
1. Abrir a aplicação. A lista de **Espaços** é pública e pode ser filtrada por estado, ruído, individual/grupo e tomadas.
2. Entrar com a conta de demonstração.
3. Num espaço, usar **Livre / Parcial / Cheia** para reportar o estado atual.
4. Clicar em **Ver horas de maior afluência** para ver o histórico de ocupação por dia da semana.
5. No separador **Sessões de estudo**: criar uma sessão, juntar-se a uma existente ou sair.

## Funcionalidades
- Listagem de espaços com estado atual e filtros
- Atualização colaborativa do estado dos espaços (reportes dos estudantes)
- Estado expira ao fim de 60 min sem reportes ("Sem informação recente")
- Histórico de ocupação por hora e dia da semana
- Sessões de estudo com limite de participantes
- Registo e autenticação (JWT, passwords com hash bcrypt)
- API REST documentada com Swagger

## Limitações conhecidas
- O estado depende da participação dos utilizadores; sem reportes recentes aparece "sem informação"
- Não há verificação de email nem recuperação de password
- Sem notificações nem aplicação móvel nativa
- O histórico só é útil depois de haver reportes suficientes

## Tecnologias
React + Vite · Node.js + Express · MongoDB Atlas · Render · Vercel

## Executar localmente
Ver `backend/README-api.md`. Resumo: `npm run install:all`, configurar `backend/.env`, `npm run seed`, `npm run dev:api` e `npm run dev:web`.