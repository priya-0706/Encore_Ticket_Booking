# Event Ticket Booking System

This repository implements the Incubyte event-ticket-booking assessment.
The source requirements are recorded in [docs/SPEC.md](docs/SPEC.md), and implementation
progress is tracked in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Current status

**The backend and main application flows are implemented.** This includes PostgreSQL-backed
authentication, event administration and search, transactional booking/cancellation, API
hardening, and a responsive React UI for discovery, booking, booking history, and event
administration. Remaining delivery work is listed in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Technology

- Backend: Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2
- Database: PostgreSQL 16
- Frontend: React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query
- Tests and checks: pytest, pytest-cov, Ruff, mypy, Vitest, React Testing Library, MSW, ESLint, Prettier

## Run locally

Prerequisites: Python 3.12, Node.js 24, `uv`, npm, and Docker Compose.

1. Copy `.env.example` to `.env` and replace the example secrets:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Start the development and test databases:

   ```powershell
   docker compose up -d db db_test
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

## Checks

Run backend checks from `backend/`:

```powershell
uv run pytest --cov=app --cov-report=term-missing
uv run ruff check app tests alembic
uv run mypy app
```

Run frontend checks from `frontend/`:

```powershell
npm run lint
npm test -- --run
npm run build
```

Latest verification: backend suite **67 passed**, **98% total coverage**, with **100% service
coverage**; all 7 frontend tests pass; Ruff, mypy, ESLint, and the production build pass. The
backend still has one upstream Starlette/httpx deprecation warning. The browser flow was exercised
for admin login, event creation, booking quantity/price, and submitting a booking. Responsive
layout was checked at 801px and 390px with no horizontal overflow.

## Documentation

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
configuration and React TypeScript app, and contributed to the health, authentication, and event
tests; security utilities; API layers; migrations; and project documentation. The recorded test
and build results are actual command output from this workspace.

**Reflection:** Please add your personal account of what AI accelerated, what required correction,
and what you personally reviewed before submission. This is intentionally left to the author.

**Chat-history export:** TODO — include the raw, unedited export of every assessment-related AI
session in `prompts/`, as required by the assessment. Do not replace exports with summaries.
