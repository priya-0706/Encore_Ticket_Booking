# Encore Event Ticket Booking

Encore is a full-stack event ticket booking application. Attendees can discover upcoming events,
filter the catalog, book tickets, and manage their bookings. Administrators can create and maintain
event listings and seat availability.

## Features

- Register and sign in with JWT-based authentication.
- Browse upcoming concerts, conferences, sports, and theatre events.
- Search and filter events by name, venue, category, dates, and ticket price.
- Book available tickets and review the total before confirming.
- View booking history and cancel eligible bookings.
- Manage event listings and add seats with an administrator account.
- Responsive interface with About Us and Contact Us pages.

Public registration creates a regular user account. Administrator access is provisioned separately
using the backend seed script.

## Technology

| Area | Technologies |
|---|---|
| Backend | Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic |
| Database | PostgreSQL 16 |
| Frontend | React 18, JavaScript, Vite, Tailwind CSS, React Router, TanStack Query |
| Validation | Ruff, mypy, ESLint, Vite production build |

## Requirements

- Python 3.12
- Node.js 24 and npm
- Docker Compose
- [`uv`](https://docs.astral.sh/uv/)

## Run locally

### 1. Configure the environment

From the repository root, copy the example file:

```powershell
Copy-Item .env.example .env
```

Set a private `JWT_SECRET` of at least 32 bytes and choose the `ADMIN_EMAIL` and
`ADMIN_PASSWORD` values for the local administrator account. Keep `.env` private.

### 2. Start PostgreSQL

```powershell
docker compose up -d db
```

The application database is available at `localhost:5432`. Its data persists in the
`postgres_data` Docker volume.

### 3. Install and start the backend

In a PowerShell terminal:

```powershell
Set-Location backend
uv sync --extra dev
uv run alembic upgrade head
uv run python scripts/seed_admin.py
uv run python scripts/seed_events.py
uv run uvicorn app.main:app --reload --port 8000
```

The seed script creates the administrator account using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from
the root `.env`. The event seed script adds six upcoming sample events; both scripts are safe to
rerun. New bookings remain pending until an administrator confirms them from **Confirm bookings**.

### 4. Start the frontend

In a second PowerShell terminal:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open the application at <http://localhost:5173>. The API runs at <http://localhost:8000>, and its
interactive documentation is available at <http://localhost:8000/docs>.

## API overview

All API routes are under `/api`.

| Purpose | Routes |
|---|---|
| Authentication | `POST /auth/register`, `POST /auth/login` |
| Event discovery | `GET /events`, `GET /events/search` |
| Event administration | `POST /events`, `PUT /events/{id}`, `DELETE /events/{id}`, `POST /events/{id}/add-seats` |
| Booking | `POST /events/{id}/book`, `GET /bookings/me`, `POST /bookings/{id}/cancel` |

Event discovery and booking require authentication. Event administration routes require the
administrator role. The API health check is at `/health`.

## Contact

The Contact Us form prepares an email draft in the user's default email application; it does not
send messages through the backend. Support email: <contactus@encore.com>.

## Code checks

Run backend checks from `backend/`:

```powershell
uv run ruff check app alembic scripts
uv run mypy app scripts
```

Run frontend checks from `frontend/`:

```powershell
npm run lint
npm run build
```
