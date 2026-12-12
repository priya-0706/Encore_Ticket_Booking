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
  build. Docker Desktop was then started and both PostgreSQL containers reached healthy status.

### Phase 2: Authentication

- Added PostgreSQL-backed `users` persistence with UUID identifiers, unique email constraint,
  lowercased email, and a role that defaults to `user`.
- Added Argon2 hashing/verification, HS256 JWT creation and decoding, required token claims,
  expiration checking, and secret-length validation.
- Added `POST /api/auth/register` and `POST /api/auth/login`. Duplicate email returns 409;
  unknown email and wrong password share the same 401 response. Tokens include the user ID and role.
- Added bearer-token and admin authorization dependencies; tokens are checked against the current
  user row so deleted users and stale role claims cannot authenticate.
- Generated and applied the initial Alembic users migration to the development PostgreSQL database.
- Auth RED tests first returned 404 against the live PostgreSQL test database. After implementation,
  auth endpoint, dependency, security, and health tests pass: **13 passed**. Ruff and mypy are clean.
- Starlette currently emits a deprecation warning because this environment's latest TestClient uses
  `httpx`; test behavior passes, but the warning should be reviewed when dependencies are finalized.

### Phase 3: Events

- Added the PostgreSQL `events` table with a UUID primary key, unique event code, category enum,
  timezone-aware start, `NUMERIC(10,2)` price, nonnegative seat check, and timestamps.
- Added admin-only create/update/delete/add-seats routes, plus authenticated upcoming-event listing
  and search. Search supports name, venue, category, inclusive date bounds, and inclusive price
  bounds; list and search responses include pagination metadata.
- Event create and update validate future timezone-aware dates. Seat inventory is excluded from
  event updates and can change through the add-seats route.
- Added injectable `Clock` abstraction for event-time decisions. Duplicate event codes are checked
  in the service and enforced by a named database constraint.
- Generated and applied the events migration. Tests cover each search filter independently,
  combined filters, pagination, past-event exclusion, access control, invalid inputs, updates,
  deletes, and seat additions.
- Current backend test suite: **35 passed** against PostgreSQL; total coverage **94%**. Ruff and
  mypy are clean. The final assessment coverage target is still pending because bookings and some
  service edge cases are not implemented yet.

### Phase 4: Bookings

- Added the PostgreSQL bookings table with foreign keys, positive-ticket constraint, price snapshot,
  booking timestamp, confirmed/cancelled status, and cancellation timestamp.
- Booking locks the event row with `SELECT ... FOR UPDATE`, validates start time and inventory,
  snapshots unit/total prices, and commits the inventory decrement with the new booking.
- Cancellation locks the booking and event rows, verifies ownership/status/start time, then updates
  status and restores inventory in one transaction. Booking history is owner-scoped and newest-first.
- Added API error handlers for ticket validation and HTTP errors so errors use the shared contract.
- Added an independent-session concurrency test: ten parallel requests for four seats result in
  exactly four confirmed bookings, six conflicts, and zero remaining seats.
- Applied the bookings migration and verified migration state matches SQLAlchemy metadata.
- Full PostgreSQL backend suite: **53 passed**, **94% total coverage**. Ruff, mypy, and frontend
  lint/test/build pass. One existing Starlette TestClient deprecation warning remains.

### Phase 5: Hardening

- Added the shared JSON error response for application, HTTP, and request-validation failures.
- Configured CORS from environment settings and added API tags/metadata to OpenAPI.
- Added database indexes for event start/category and booking user lookup.
- Added an idempotent admin seed script that reads credentials from environment settings.
- Verified Alembic metadata matches the migration head; the backend suite passes **67 tests** at
  **98% total coverage**, with **100% coverage across services**. Ruff and mypy pass. Focused
  service-edge tests cover constraint races, timezone validation, and missing-event behavior.

### Phase 6: Frontend

- Replaced the starter screen with a responsive Encore interface: login/registration, protected
  routes, event discovery and filters, event cards, a ticket quantity/total dialog, booking
  history/cancellation, and admin event management.
- The API client attaches bearer tokens, translates API errors, and clears stored authentication
  on HTTP 401. Authentication state is persisted in local storage and admin routes are gated by
  the current frontend user role.
- Added Vitest/React Testing Library tests using MSW for login/session persistence, 401 handling,
  admin route gating, cancellation visibility, and event-card booking rules.
- Fixed the filter layout after measuring horizontal overflow at tablet width. Browser checks at
  801px and 390px show document width equals viewport width.
- Per the user's clarified preference, frontend source, tests, and Vite config use JavaScript/JSX
  rather than the TypeScript frontend prescribed by the assessment playbook. The backend remains
  Python/FastAPI as specified.
- Tailwind is used for shared layout utilities and reusable base styles via `@apply`; custom CSS
  remains for the Encore artwork, gradients, and responsive visual details.
- Latest frontend checks: **7 tests pass**, ESLint passes, and `vite build` succeeds.
- Browser smoke flow verified admin login, event creation, opening the booking dialog, changing
  quantity to 2, the displayed `$70.00` total, and successful booking.

## Component notes

Implementation work is complete for the main backend and frontend flows. Remaining delivery work:
capture genuine screenshots into `docs/screenshots/`, add raw unedited assessment-session exports
to `prompts/` where available, and complete the author's personal AI-use reflection. These items
are not represented as complete.

## How the current implementation works

- `app/main.py` creates the FastAPI application and mounts the auth router under `/api`.
- Auth request/response data is validated by Pydantic schemas. The router delegates to
  `AuthService`; the service applies the account rules and calls `UserRepository` for SQLAlchemy
  access. The repository owns queries and persistence.
- Registration normalizes email, checks for an existing account, hashes the password with Argon2,
  and relies on a named database unique constraint as the final duplicate guard. Registration sets
  the role in the service, not from request data.
- Login uses one generic unauthorized error for an unknown account and an incorrect password.
  Successful login returns a signed HS256 JWT with subject, role, issue time, and expiry.
- `get_current_user` validates the token and fetches the user from PostgreSQL; authorization uses
  that current database role. `require_admin` rejects non-admin users with the shared 403 error.
- App, HTTP, and request validation errors serialize to
  `{ "error": { "code", "message", "details" } }`.
- The test fixture refuses non-PostgreSQL URLs and refuses the development DB URL. Each
  integration test uses a PostgreSQL connection wrapped in an outer transaction; session commits
  use savepoints, and fixture teardown rolls back and drops the test schema.
- Alembic reads `DATABASE_URL` from the process environment or root `.env`. Migration scripts are
  formatted by Ruff after generation. The initial users migration has been applied to the
  development database.
- The frontend's `apiRequest` helper centralizes requests to `VITE_API_URL`, attaches the saved
  bearer token, surfaces API error codes/messages, and dispatches an auth-expired event on 401.
- React Router wraps private and admin-only screens in `ProtectedRoute`; TanStack Query fetches and
  invalidates event and booking data. MSW-backed tests run in Vitest's jsdom environment.
- Docker Compose persists development PostgreSQL data with the `postgres_data` named volume mounted
  at `/var/lib/postgresql/data`; the isolated test database is available on host port 5433. No
  external third-party API is configured or required; the UI only calls this project's FastAPI API.
