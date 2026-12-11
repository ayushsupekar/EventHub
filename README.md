# EventHub

EventHub is a full-stack event ticket booking platform built with Django REST Framework and React.

## Phase 1 Foundation

This repository currently contains the fresh project scaffold, environment templates, database configuration, test tooling, linting, formatting, and the Scarlet & Black frontend foundation.

Authentication is implemented. Event management, booking, and payment functionality are intentionally not implemented yet.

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
