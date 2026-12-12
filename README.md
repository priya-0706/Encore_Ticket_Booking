# Event Ticket Booking System

This repository implements the Incubyte event-ticket-booking assessment.
The source requirements are recorded in [docs/SPEC.md](docs/SPEC.md), and implementation
progress is tracked in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Current status

**The backend and main application flows are implemented.** This includes PostgreSQL-backed
authentication, event administration and search, transactional booking/cancellation, API
hardening, and a responsive React UI for discovery, booking, booking history, and event
administration. The UI also includes About Us and Contact Us pages, with a shared footer across
the app. Remaining delivery work is listed in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Technology

- Backend: Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2
- Database: PostgreSQL 16
- Frontend: React 18, JavaScript/JSX, Vite, Tailwind CSS, React Router, TanStack Query
- Checks: Ruff, mypy, ESLint, and Vite production build

## Run locally

Prerequisites: Python 3.12, Node.js 24, `uv`, npm, and Docker Compose.

1. Copy `.env.example` to `.env` and replace the example secrets:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Start the development database:

   ```powershell
   docker compose up -d db
   ```

3. Install backend dependencies and apply migrations:

   ```powershell
   Set-Location backend
   uv sync --extra dev
   uv run alembic upgrade head
   ```

4. Create the configured admin account:

   ```powershell
   uv run python scripts/seed_admin.py
   ```

   Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` first. The seed command is safe to rerun.

5. Run the backend:

   ```powershell
   Set-Location backend
   uv run uvicorn app.main:app --reload --port 8000
   ```

   The health endpoint is available at `http://localhost:8000/health`.
6. Run the frontend in another terminal:

   ```powershell
   Set-Location frontend
   npm ci
   npm run dev
   ```

## Services and local configuration

- Docker Compose starts PostgreSQL 16. The development database is `tickets` on `localhost:5432`;
  its named Docker volume `postgres_data` is mounted at `/var/lib/postgresql/data` so data survives
  container restarts.
- FastAPI is the application's only API service. It runs at `http://localhost:8000`; interactive
  API documentation is at `http://localhost:8000/docs`. The React app runs at
  `http://localhost:5173` and calls it using `VITE_API_URL`.
- No external maps, payments, email services, or third-party API keys are used. The Contact Us form
  prepares a `mailto:` draft and the footer links to the support email; the user reviews and sends
  messages in their email app. You only need the local database and this project's backend API for
  the implemented flows.
- Replace `JWT_SECRET` with a random value of at least 32 bytes, and set `ADMIN_EMAIL` /
  `ADMIN_PASSWORD` before running the seed script. The Compose database credentials in the
  example are for local development only.
- The test sources were deleted as requested; the assessment's TDD/testing criteria are therefore
  not satisfied in the current worktree. Earlier test and coverage values in `docs/DEVELOPMENT.md`
  are historical and do not describe the current checkout.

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

Automated test source files were removed at the project owner's request. CI now runs lint/type
checks and a production build; it does not run automated tests or produce coverage reports. Ruff,
mypy, ESLint, and the production build were verified after the test files were removed. The browser
flow was exercised for admin login, event creation, booking quantity/price, and submitting a
booking. Responsive layout was checked at 801px and 390px with no horizontal overflow.

## Documentation

- [docs/SETUP.md](docs/SETUP.md): Windows local setup, PostgreSQL, JWT secret, and run instructions
- [docs/SPEC.md](docs/SPEC.md): extracted assessment requirements
- [docs/API.md](docs/API.md): planned API routes and error contract
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): implementation sequence, design notes, and verified work log
- [AGENTS.md](AGENTS.md): repository build playbook

## Screenshots and submission

Screenshots and the raw chat-history exports remain delivery items. No screenshot or session export
is included unless it can be captured directly from the real application/session.

## My AI Usage

**Tool used:** GitHub Copilot (Copilot SDK in VS Code).

**How it was used:** Reviewed the supplied assessment and playbook, scaffolded the initial
configuration and React app, and contributed to backend behavior, security utilities, API layers,
migrations, frontend features, and project documentation. The test and build results in the
development log are historical command output from before the test sources were removed.

**Reflection:** Please add your personal account of what AI accelerated, what required correction,
and what you personally reviewed before submission. This is intentionally left to the author.

**Chat-history export:** TODO — include the raw, unedited export of every assessment-related AI
session in `prompts/`, as required by the assessment. Do not replace exports with summaries.
