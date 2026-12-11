# EventHub

EventHub is a full-stack event ticket booking platform built with Django REST Framework and React.

## Phase 1 Foundation

This repository currently contains the fresh project scaffold, environment templates, database configuration, test tooling, linting, formatting, and the Scarlet & Black frontend foundation.

Authentication, event management, booking, and payment functionality are intentionally not implemented yet.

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

## Foundation verification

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
