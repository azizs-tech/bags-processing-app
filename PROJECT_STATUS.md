# Project Status

**Project:** BagFlow — personal bag-order management  
**Preferences:** English · RUB · light and dark themes

## Merged into main
- **T-01 — PR #1:** Next.js foundation, responsive dashboard shell, theme switch, CI, Docker, and exact kopeck finance helper.
- **T-02 — PR #2:** PostgreSQL order schema, typed order contracts, validation, row-level security, and local migration tests.
- **T-03 — PR #3:** Browser-local order list and create/edit/delete workflows with validation and tests.
- **T-04 — PR #4:** Guided order status transitions, partial-return recording, domain validation, and tests.

## Merged into main
- **T-05 — PR #5:** Live order counts, in-transit capital, expected in-transit profit, and realized profit after returns.

## In progress
- **T-06 — Profile and preferences:** Local profile details, English/RUB defaults, and persistent light/dark appearance preferences.

## Important data limitation
The MVP currently stores orders in this browser's local storage for a single-user prototype. Orders do not sync across browsers or devices and this is not a substitute for authenticated PostgreSQL persistence. Avoid entering sensitive customer information. The Supabase schema from T-02 is not connected yet. Connecting a hosted database requires explicit approval and credentials.

## Not started
- Authentication and multi-user operation.
- Polish, accessibility, end-to-end coverage, and deployment preparation.
