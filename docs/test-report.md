# EventHub Test Report

## Execution Summary

- Execution date: 2026-12-11
- Backend framework: Django 5.2.9 / Django REST Framework 3.16.1
- Frontend framework: React 19 / Vite 8
- Python: 3.13.5
- Node.js: 22.17.1
- Backend test settings: live PostgreSQL `test_eventhub_db`
- Frontend test environment: jsdom

## Backend Results

- Tests executed: 73
- Passed: 73
- Failed: 0
- Skipped: 0
- Accounts coverage: 98% in the Phase 2 report
- Combined application coverage in the final run: 91%
- Ruff: passed
- Django system check: passed
- Migration consistency: no changes detected

## Frontend Results

- Vitest test files: 1 passed
- Vitest tests: 1 passed
- ESLint: passed
- Prettier: passed
- Production build: passed

## Runtime Smoke Evidence

- OpenAPI schema endpoint returned HTTP 200 at `http://localhost:8000/api/schema/`.
- Public payment-mode endpoint returned `payment_enabled=false`, `payment_provider=mock`, `currency=INR`.
- Login page rendered from `http://localhost:4173/login` and was captured as `docs/screenshots/login.png`.
- Frontend smoke server and Django development server both started successfully.

## PostgreSQL Verification

PostgreSQL 19 was running on `localhost:5432` and Django migrated successfully into `eventhub_db`. PostgreSQL catalog verification found 15 public tables, 129 constraints and 57 indexes.

Real separate-connection concurrency tests passed:

- Two concurrent bookings for five seats with requests of four tickets each: exactly one succeeded and remaining seats were one.
- Two concurrent cancellations: exactly one succeeded and seats restored once.
- Two concurrent duplicate mock checkouts: one transaction identity was used and available seats were reduced exactly once.

## Known Residual Risks

- Real PostgreSQL concurrency and overselling tests require a live PostgreSQL 17/18 server.
- Frontend behavior tests are intentionally limited and should be expanded for every major workflow.
- Payment mode remains mock-only; no real financial provider is integrated.
