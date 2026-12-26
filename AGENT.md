# BagFlow — Agent Guide

## 1. Mission
BagFlow is a personal bag-order operations dashboard. It helps the owner track orders across sales platforms and delivery companies, monitor bag models and quantities, record purchase/selling prices, handle returns, and understand profit and capital tied up in transit.

## 2. Current state

| Area | Status | Key files |
|---|---|---|
| Project foundation and dashboard shell | 🟡 | `src/app`, `src/components` |
| Order schema and typed data access | 🟡 | `supabase/migrations`, `src/lib/orders.ts` |
| Order CRUD MVP (browser-local) | 🟡 | `src/components/orders-workspace.tsx`, `src/lib/local-order-repository.ts` |
| Returns and status workflow | 🟢 | `src/lib/orders.ts`, `src/components/orders-workspace.tsx` |
| Financial reporting | 🟡 | `src/lib/finance.ts` |
| Authentication / multi-user | 🟡 | `src/components/auth-gate.tsx`, `src/lib/supabase-order-repository.ts` |
| CI and container setup | 🟡 | `.github/workflows/ci.yml`, `Dockerfile` |

## 3. Architecture
- **Web:** Next.js App Router + React + TypeScript. Chosen because this is a responsive dashboard and a single TypeScript codebase keeps the UI and business logic together.
- **Styling:** plain CSS with design tokens and CSS variables; lightweight and theme-friendly.
- **Data and auth:** Supabase Auth + PostgreSQL via the browser Supabase client. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; apply the existing orders migration to the target Supabase project. Row-level security remains the authorization boundary.
- **Tests:** Vitest for pure business logic.
- **CI / packaging:** GitHub Actions and Docker.
- **Rejected:** Flutter, because the first target is a browser-based dashboard; a separate Python API, because it adds another runtime before there is a concrete need.

### Order data model
Orders belong to an `owner_id` linked to `auth.users`; row-level security scopes every operation to `auth.uid()`. The migration is in `supabase/migrations`. Prices are persisted as PostgreSQL `BIGINT` kopecks and exposed to TypeScript only as safe integers. Each order records platform, delivery company, bag model, order date, quantity, returned quantity, status, notes, and timestamps. Partial returns are represented by `returned_quantity`; the `returned` status is reserved for fully returned orders.

## 4. Setup and commands
Requirements: Node.js 20.9+ and npm.
- Install: `npm install`
- Development: `npm run dev`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Tests: `npm test`
- Local database migration tests: included in `npm test` using embedded PostgreSQL (PGlite); no hosted database is contacted.
- Production build: `npm run build`
- Docker build: `docker build -t bagflow .`

Copy `.env.example` to `.env.local` only when local environment variables are needed. Never commit real secrets.

## 5. Conventions
- TypeScript strict mode; prefer small typed functions.
- Keep financial calculations in pure functions under `src/lib`.
- Use integer minor currency units for persisted money and avoid floating-point totals.
- Branch format: `feat/T-XX-short-slug`, `fix/...`, `docs/...`, or `chore/...`.
- Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- One backlog task per branch and pull request. PRs explain what changed, why, how it was tested, and the task ID.

## 6. Hard rules
- Do not apply hosted/production database migrations or change hosted infrastructure without the owner's explicit approval.
- Do not deploy, change hosting/DNS/secrets, spend money, enable paid APIs/integrations, or enable schedulers without approval.
- Do not delete data, force-push shared branches, or rewrite published history.
- Never commit secrets or fabricate test/build results.
- Keep future integrations inert until credentials and approval are provided.

## 7. Workflow
1. Read this file, `improvement.md`, and `PROJECT_STATUS.md`.
2. Check open PRs and recent commits before claiming a task.
3. Claim one task in this backlog and commit the claim on its own task branch.
4. Implement only that task; add/update tests and documentation.
5. Run lint, typecheck, tests, and build. Report any check that could not be run.
6. Open a PR against `main`; do not merge without review and green CI.
7. After merge, update this backlog, `improvement.md`, and `PROJECT_STATUS.md` in place.

Definition of done: lint, typecheck, tests, build, CI, docs, and PR description are complete.

## 8. Task backlog

| ID | Status | Description | Acceptance |
|---|---|---|---|
| T-01 | Done · merged PR #1 · 2026-12-26 | Bootstrap Next.js project, CI/container setup, documentation, and responsive dashboard shell. | App scaffold and dashboard compile; finance helper tests pass; lint, typecheck, tests, and build pass; PR opened. |
| T-02 | Done · merged PR #2 · 2026-12-26 | Add a PostgreSQL schema and typed local data access contracts for orders, designed for future user ownership. | Schema reviewed; money stored exactly; migration and owner isolation tested locally; no hosted migration. |
| T-03 | Done · merged PR #3 · 2026-12-26 | Implement order list and create/edit/delete workflows using browser-local persistence until authentication is connected. | Validated CRUD flows with tests; destructive actions require confirmation; local-only limitation documented. |
| T-04 | Done · merged PR #4 · 2026-12-26 | Implement order statuses and partial-return recording. | Partial returns preserve original quantities and reconcile returned units. |
| T-05 | Done · merged PR #5 · 2026-12-26 | Add dashboard and financial summaries. | Completed, returned, and in-transit metrics reconcile against order records. |
| T-06 | Done · merged PR #6 · 2026-12-26 | Add profile, preferences, and light/dark theme persistence. | English and RUB defaults; theme choice persists locally. |
| T-07 | In progress · agent-gpt6 · 2026-12-26 | Add email/password authentication and Supabase-backed order persistence. | Sign-in/sign-up works; CRUD is scoped to the signed-in user and protected by RLS; no service-role key in the browser. |
| T-08 | Planned | Polish, accessibility, end-to-end coverage, and deployment preparation. | CI green, responsive/accessibility checks documented, deployment remains owner-gated. |
