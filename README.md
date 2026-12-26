# BagFlow

A personal dashboard for tracking bag orders, delivery progress, returns, purchase costs, selling prices, and profit. The initial interface uses English and Russian rubles (RUB), with light and dark appearance options.

## Requirements
- Node.js 20.9 or newer
- npm

## Run locally
```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Quality checks
```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Docker
```bash
docker build -t bagflow .
docker run --rm -p 3000:3000 bagflow
```

## Database development
- The order schema is in `supabase/migrations/` and targets Supabase Postgres.
- Migration tests use an embedded local PostgreSQL engine as part of `npm test`; they do not connect to a hosted database.
- Do not apply migrations to a hosted project without explicit owner approval.

## Project notes
- The current dashboard is an initial shell; it does not yet save orders.
- Do not add real credentials to the repository. See `.env.example`.
- Read [AGENT.md](./AGENT.md) for architecture, workflow, backlog, and owner-gated actions.
