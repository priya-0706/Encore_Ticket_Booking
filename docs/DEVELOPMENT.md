# Development Notes

This document records what has actually been created, how each part works, and what remains.
It is a progress record, not a substitute for the assessment in [SPEC.md](SPEC.md).

## Build sequence

The implementation follows [AGENTS.md](../AGENTS.md) in order: Foundation, Auth, Events,
Bookings, Hardening, Frontend, then Docs & Delivery. Backend behavior is developed test-first:
commit a failing test (RED), implement only what makes it pass (GREEN), and refactor separately.

## Work log

### Started

- Reviewed the assessment PDF, repository playbook, and README before implementation.
- Confirmed the workspace is a fresh, uninitialized repository with no application source yet.
- Set up Python 3.12.13 through `uv` and Node.js 24 for local development.
- Initialized Git on `main`; commits use Conventional Commit prefixes and the required Copilot trailer.

### Phase 1: Foundation

- Added PostgreSQL 16 development and test services in `docker-compose.yml`, plus `.env.example`
  and ignore rules that keep `.env` and generated files out of version control.
- Created the FastAPI backend package, Python dependency lock, Ruff/mypy/pytest configuration,
  React 18 + Vite + TypeScript frontend scaffold, Tailwind, ESLint, Prettier, and Vitest tooling.
- Preserved the assessment's extracted text in [SPEC.md](SPEC.md) and documented the API
  contract in [API.md](API.md).
- Initialized Alembic and configured it to read the database URL from the root `.env` or process
  environment. Added a PostgreSQL-only test-session fixture with per-test transaction rollback.
- Added `/health` using the required test-first sequence. RED commit `bc4137c` failed with HTTP 404;
  GREEN commit `3841c14` passes with HTTP 200 and `{"status":"ok"}`.
- Added GitHub Actions jobs for backend lint/type checks/tests and frontend lint/tests/build.
- Verified so far: health test (1 passed), Ruff, mypy, ESLint, Vitest (1 passed), and Vite production
  build. The local Docker engine is unavailable, so PostgreSQL service startup and DB-backed tests
  could not be run locally yet.

## Component notes

The API and application layers beyond the health endpoint remain unimplemented. This is a staged
build record; the contract and feature descriptions elsewhere are specifications, not claims that
those features are already available.
Do not treat planned or placeholder items in README as completed functionality.
