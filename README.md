# AureaBagsFlow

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

## Order storage during the MVP
- The order workspace and dashboard use this browser's local storage for a single-user prototype.
- Orders do not sync across browsers or devices. Avoid entering sensitive customer information until authenticated database persistence is connected.
- The Supabase/PostgreSQL schema is prepared, but no hosted database is connected or migrated.

## Returns and order status
- Orders move from pending to in transit, then completed; cancellation is available before completion.
- Returns can be recorded only for completed orders. Partial returns accumulate without changing the original order quantity; the order becomes returned when every unit has been returned.
- Return quantities are validated as positive whole units and cannot exceed the remaining quantity.

## Database development
- The order schema is in `supabase/migrations/` and targets Supabase Postgres.
- Migration tests use an embedded local PostgreSQL engine as part of `npm test`; they do not connect to a hosted database.
- Do not apply migrations to a hosted project without explicit owner approval.

## Project notes
- The dashboard includes live order counts, in-transit capital, expected in-transit profit, and realized profit after returns.
- Financial totals are calculated in integer kopecks and formatted as RUB; pending orders are excluded from in-transit capital, and cancelled orders are excluded from realized profit.
- Do not add real credentials to the repository. See `.env.example`.
- Read [AGENT.md](./AGENT.md) for architecture, workflow, backlog, and owner-gated actions.
