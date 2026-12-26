# Project Status

**Project:** BagFlow — personal bag-order management  
**Preferences:** English · RUB · light and dark themes

## Merged into main
- **T-01 — PR #1:** Next.js foundation, responsive dashboard shell, theme switch, CI, Docker, and exact kopeck finance helper.
- **T-02 — PR #2:** PostgreSQL order schema, typed order contracts, validation, row-level security, and local migration tests.

## In progress
- **T-03 — Order CRUD:** Order list, add/edit/delete form, browser-local repository, and tests are being implemented on `feat/T-03-order-crud`.

## Important data limitation
The T-03 MVP currently stores orders in this browser's local storage. This is suitable for trying the single-user interface, but it does not sync across browsers/devices and is not a substitute for authenticated PostgreSQL persistence. The Supabase schema from T-02 is not connected yet. Do not enter sensitive customer information. Connecting a hosted database requires explicit approval and credentials.

## Not started
- Dedicated partial-return workflow and status transitions.
- Live dashboard and financial summaries.
- Profile and account preferences.
- Authentication and multi-user operation.
- Deployment preparation.
