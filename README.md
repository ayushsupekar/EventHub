# EventHub

EventHub is a full-stack event ticket booking platform built with Django REST Framework and React.

## Phase 1 Foundation

This repository currently contains the fresh project scaffold, environment templates, database configuration, test tooling, linting, formatting, and the Scarlet & Black frontend foundation.

Authentication, event management, booking, cancellation and mock payment functionality are implemented.

## Prerequisites

- Python 3.13+
- Node.js 22+
- npm 10+
- PostgreSQL 17 or 18
- Git

## Backend setup

```powershell
python -m venv .venv
& .\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
Copy-Item backend\.env.example backend\.env
& .\.venv\Scripts\python.exe backend\manage.py migrate
& .\.venv\Scripts\python.exe backend\manage.py runserver
```

## Frontend setup

```powershell
Copy-Item frontend\.env.example frontend\.env.local
cd frontend
npm install
npm run dev
```

## PostgreSQL setup

Create a database named `eventhub_db`, configure `backend/.env`, then run Django migrations.

## Phase 2 Authentication API

- `POST /api/auth/register`: Register a standard `USER` account.
- `POST /api/auth/login`: Authenticate with username and password; returns an access token and sets an HttpOnly refresh cookie.
- `POST /api/auth/refresh`: Return a new access token from a JSON `refresh` field or HttpOnly cookie.
- `POST /api/auth/logout`: Blacklist a refresh token and delete the refresh cookie.
- `GET /api/auth/me`: Return the authenticated user profile.

Registration ignores `is_staff` and all privileged fields, so clients cannot register an administrator.

### Postman testing

1. Send `POST http://localhost:8000/api/auth/register` with JSON containing `username`, `email`, `password`, and `confirm_password`.
2. Send `POST /api/auth/login` with `username` and `password`.
3. Copy the returned `access` token.
4. Add `Authorization: Bearer <access-token>` to requests to `/api/auth/me`.
5. Send `POST /api/auth/refresh` with `{"refresh":"<refresh-token>"}` or rely on the login refresh cookie.
6. Send `POST /api/auth/logout` with the refresh token and access token.

## Phase 3 Event Management API

- `POST /api/events`: Admin-only event creation.
- `GET /api/events`: Paginated upcoming events.
- `GET /api/events/search`: Authenticated event search and combined filters.
- `GET /api/events/:id`: Authenticated event detail.
- `PUT /api/events/:id`: Admin-only event update.
- `DELETE /api/events/:id`: Admin-only eligible event deletion.
- `GET /api/admin/events`: Admin-only past and upcoming event listing.

Create-event and update-event request:

```json
{
  "event_code": "EVT-001",
  "name": "Mumbai Music Fest",
  "venue": "Mumbai",
  "category": "concert",
  "date_time": "2027-01-25T18:00:00+05:30",
  "ticket_price": "499.00",
  "seats_available": 100
}
```

Search parameters support `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price`, `page`, and `page_size`.

Event codes are unique and normalized to uppercase. Event prices and seat quantities use validated non-negative values. Event date-time values must be timezone-aware and in the future. Event deletion uses the protected-history policy: eligible events may be deleted, while events associated with future booking or payment history must return `409`.

### Event Postman testing

1. Login and copy the access token.
2. Create an event with `POST /api/events` using an admin account and `Authorization: Bearer <access-token>`.
3. Verify duplicate event codes return `400`.
4. Call `GET /api/events/search?category=concert&min_price=400&max_price=600`.
5. Update the event with `PUT /api/events/<id>`.
6. Delete it with `DELETE /api/events/<id>`.
7. Call `GET /api/admin/events` as an administrator.

## Final Test Evidence

- Backend tests: 73 passed against live PostgreSQL.
- Backend application coverage: 91%.
- Frontend: one Vitest test passed.
- ESLint: passed.
- Prettier: passed.
- Frontend production build: passed.
- Ruff: passed.
- Django system check: passed.
- Migration consistency: no changes detected.
- OpenAPI schema served successfully.
- Login page screenshot: [docs/screenshots/login.png](docs/screenshots/login.png).

PostgreSQL 19 is verified on `localhost:5432`. Django applies migrations to `eventhub_db`, and the complete test suite runs against `test_eventhub_db`, including real separate-connection concurrency tests.

## My AI Usage

- AI tool used: GitHub Copilot.
- Assistance included project scaffolding, implementation planning, Django and React code generation, test-first test creation, debugging, lint refactoring, documentation and Git commit preparation.
- Generated code was reviewed through focused test suites, Django checks, Ruff, ESLint, Prettier and Vite builds.
- Live PostgreSQL was subsequently installed and verified. Real separate-connection concurrency tests for booking, cancellation and mock checkout now pass.
- The complete exported AI chat history was not available through the local tools. The developer must review and complete this section and add permitted complete chat exports under `prompts/`.

## Sample Events and Administrator

Create relative-date demo events:

```powershell
& .\.venv\Scripts\python.exe backend\manage.py seed_events
```

Create an administrator locally (no credentials are committed):

```powershell
& .\.venv\Scripts\python.exe backend\manage.py createsuperuser
```

The command reuses event codes, so rerunning it is safe.

## Known Limitations

- Production database credentials must remain in a local, ignored `.env` file and must not be committed.
- Frontend automated coverage is currently limited to a foundation authentication test.
- The mock payment gateway does not process real funds.
- Screenshots show the actual running login page and may require the local environment to be running for a fresh view.

## Mock Payment

Payment processing is mock-only and disabled by default. Set `PAYMENT_ENABLED=True` to enable checkout. Checkout requires an `Idempotency-Key` header, while `simulation_result` allows `SUCCESS` or `FAILED` in mock mode only.

No real financial credentials or transactions are supported or stored.

## Verification

```powershell
& .\.venv\Scripts\python.exe backend\manage.py check
& .\.venv\Scripts\python.exe -m pytest backend
& .\.venv\Scripts\python.exe -m ruff check backend
cd frontend
npm run test:run
npm run lint
npm run format:check
npm run build
```
