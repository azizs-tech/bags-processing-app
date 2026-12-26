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

## Project notes
- The current dashboard is an initial shell; it does not yet save orders.
- Do not add real credentials to the repository. See `.env.example`.
- Read [AGENT.md](./AGENT.md) for architecture, workflow, backlog, and owner-gated actions.
