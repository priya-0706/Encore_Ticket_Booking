# Local setup guide

This guide covers the services and configuration needed to run the project on Windows. The backend
is Python/FastAPI, the frontend is React with JavaScript/JSX and Tailwind CSS, and PostgreSQL runs
in Docker Compose. Java/JDK and third-party API accounts are not required.

## Prerequisites

- Docker Desktop with Docker Compose
- Python 3.12 and `uv`
- Node.js and npm

## 1. Configure the root `.env`

Run these commands from the repository root:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

In `.env`, set `JWT_SECRET` to a new random value of at least 32 bytes. You can generate one in
PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$jwtSecret = [Convert]::ToBase64String($bytes)
$rng.Dispose()
$jwtSecret
```

Copy the printed value into the `JWT_SECRET` line in `.env`. Also set `ADMIN_EMAIL` and
`ADMIN_PASSWORD` to the credentials you want for your local admin account. Keep `.env` private and
uncommitted; `.gitignore` excludes it. Do not put `JWT_SECRET` in the frontend or expose it in the
browser.

The backend reads this root `.env` when running from either the repository root or `backend/`.
`JWT_SECRET` signs and verifies access tokens on the backend. You do not manually create a JWT:
after a successful login, the API issues a token and the frontend stores and sends it automatically.

## 2. Start PostgreSQL

From the repository root:

```powershell
docker compose up -d db db_test
docker compose ps
```

Compose starts two PostgreSQL 16 databases:

| Service | Host address | Database | Purpose |
|---|---|---|---|
| `db` | `localhost:5432` | `tickets` | Local application data |
| `db_test` | `localhost:5433` | `tickets_test` | Automated backend tests |

The development database uses the named Docker volume `postgres_data`, mounted at
`/var/lib/postgresql/data`, so its data survives container restarts and ordinary
`docker compose down`. The test database is separate and should only contain disposable test data.
The Compose username/password in the example are for local development only.

## 3. Install, migrate, seed, and run the backend

In a PowerShell terminal:

```powershell
Set-Location backend
uv sync --extra dev
uv run alembic upgrade head
uv run python scripts/seed_admin.py
uv run uvicorn app.main:app --reload --port 8000
```

The seed command creates the admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`; run
it after migrations. It is create-only: if that admin email already exists, it reports that and
does not replace the stored password hash. Changing `ADMIN_PASSWORD` alone will not reset an
existing account. The API is at `http://localhost:8000`, and its interactive documentation is at
`http://localhost:8000/docs`.

## 4. Run the frontend

In a second terminal:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. The login and registration screens can be previewed without logging
in. Event, booking, and admin data requires the backend and database to be running. Use `localhost`
consistently: `http://127.0.0.1:5173` is a different browser origin and is not included in the
default CORS configuration.

The frontend calls this project's API using `VITE_API_URL` (default
`http://localhost:8000/api`). No external payment, maps, email, or other third-party API is
configured or required.

## 5. Run checks

Backend checks use the test database on port 5433:

```powershell
Set-Location backend
$env:TEST_DATABASE_URL = "postgresql+psycopg://postgres:postgres@localhost:5433/tickets_test"
uv run pytest --cov=app --cov-report=term-missing
uv run ruff check app tests alembic scripts
uv run mypy app scripts
Remove-Item Env:TEST_DATABASE_URL
```

Frontend checks:

```powershell
Set-Location frontend
npm run lint
npm test -- --run
npm run build
```

## Troubleshooting

### `RuntimeError: JWT_SECRET must be configured`

The backend cannot find `JWT_SECRET`. Confirm that `.env` exists in the repository root (not only
inside `backend/`) and has a non-empty `JWT_SECRET` value at least 32 bytes long. Restart Uvicorn
after editing `.env`.

### Admin login returns 401 after the seed says the account already exists

The seed command does not reset an existing admin's password. The password in `.env` only applies
when the account is first created; an existing account's stored password hash must be reset
explicitly.

### Login fails after changing `JWT_SECRET`

Changing the signing secret invalidates previously issued access tokens. Sign out and log in again.

### Frontend reports a CORS or connection error

Confirm PostgreSQL is healthy, the backend is running on port 8000, and the browser URL is
`http://localhost:5173`. Check that `CORS_ORIGINS` and `VITE_API_URL` in the root `.env` match the
values in `.env.example`.

### Remove local containers

`docker compose down` stops and removes the containers but preserves the development database
volume. `docker compose down -v` also deletes the named volume and all local development data; use
that only when you intentionally want to reset the database.
