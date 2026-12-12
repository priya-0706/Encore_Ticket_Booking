# Event Ticket Booking System

This repository is a staged implementation of the Incubyte event-ticket-booking assessment.
The source requirements are recorded in [docs/SPEC.md](docs/SPEC.md), and implementation
progress is tracked in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Current status

**Foundation phase only.** The current application includes a FastAPI `/health` endpoint and the
React/Vite starter screen. Authentication, event management, bookings, and the final UI are not
implemented yet. The API contract is being established in [docs/API.md](docs/API.md).

## Technology

- Backend: Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2
- Database: PostgreSQL 16
- Frontend: React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query
- Tests and checks: pytest, pytest-cov, Ruff, mypy, Vitest, React Testing Library, ESLint, Prettier

## Run locally

Prerequisites: Python 3.12, Node.js 24, `uv`, npm, and Docker Compose.

1. Copy `.env.example` to `.env` and replace the example secrets.
2. Start the development and test databases:

   ```powershell
   docker compose up -d db db_test
   ```

3. Run the backend:

   ```powershell
   Set-Location backend
   uv sync --extra dev
   uv run uvicorn app.main:app --reload --port 8000
   ```

   The health endpoint is available at `http://localhost:8000/health`.
4. Run the frontend in another terminal:

   ```powershell
   Set-Location frontend
   npm ci
   npm run dev
   ```

5. Apply database migrations after they are added:

   ```powershell
   Set-Location backend
   uv run alembic upgrade head
   ```

## Checks

Run backend checks from `backend/`:

```powershell
uv run pytest --cov=app --cov-report=term-missing
uv run ruff check app tests
uv run mypy app
```

Run frontend checks from `frontend/`:

```powershell
npm run lint
npm test -- --run
npm run build
```

Verified foundation results so far: backend health test **1 passed**, frontend smoke test
**1 passed**, Ruff and mypy clean, ESLint clean, and production build successful. PostgreSQL-backed
tests are not yet available locally because the Docker engine is not running. These results cover
the foundation only, not the complete assessment.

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
configuration and React TypeScript app, and created the health endpoint test and implementation.
The recorded test and build results are actual command output from this workspace.

**Reflection:** TODO — add your own honest account of what AI accelerated, what required correction,
and what you personally reviewed before submission.

**Chat-history export:** TODO — include the raw, unedited export of every assessment-related AI
session in `prompts/`, as required by the assessment. Do not replace exports with summaries.
