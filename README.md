# Event Ticket Booking System

This repository is a staged implementation of the Incubyte event-ticket-booking assessment.
The source requirements are recorded in [docs/SPEC.md](docs/SPEC.md), and implementation
progress is tracked in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Current status

**Phases 1–3 are complete.** The backend includes `/health`, PostgreSQL-backed registration and
login, JWT authentication, and event administration, listing, search, and seat additions. Booking
workflows and the final frontend UI are not implemented yet. The current frontend is the React/Vite
starter screen.

## Technology

- Backend: Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2
- Database: PostgreSQL 16
- Frontend: React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query
- Tests and checks: pytest, pytest-cov, Ruff, mypy, Vitest, React Testing Library, ESLint, Prettier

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

4. Run the backend:

   ```powershell
   Set-Location backend
   uv run uvicorn app.main:app --reload --port 8000
   ```

   The health endpoint is available at `http://localhost:8000/health`.
5. Run the frontend in another terminal:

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

Verified so far: backend health, authentication, authorization, and event tests **35 passed**
against PostgreSQL; current backend coverage is **94%**. Ruff and mypy are clean. Frontend smoke
test **1 passed**, ESLint is clean, and the Vite production build succeeds. These results cover
implemented phases only, not the complete assessment or final 100% services coverage target.

## Documentation

- [docs/SPEC.md](docs/SPEC.md): extracted assessment requirements
- [docs/API.md](docs/API.md): planned API routes and error contract
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): implementation sequence, design notes, and verified work log
- [AGENTS.md](AGENTS.md): repository build playbook

## Screenshots and submission

Screenshots, final test report, and public repository or Git bundle link will be added after the
corresponding application features are implemented and verified.

## My AI Usage

**Tool used:** GitHub Copilot (Copilot SDK in VS Code).

**How it was used:** Reviewed the supplied assessment and playbook, scaffolded the initial
configuration and React TypeScript app, and contributed to the health, authentication, and event
tests; security utilities; API layers; migrations; and project documentation. The recorded test
and build results are actual command output from this workspace.

**Reflection:** TODO — add your own honest account of what AI accelerated, what required correction,
and what you personally reviewed before submission.

**Chat-history export:** TODO — include the raw, unedited export of every assessment-related AI
session in `prompts/`, as required by the assessment. Do not replace exports with summaries.
