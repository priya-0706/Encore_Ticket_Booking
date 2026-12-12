# AGENTS.md — Build Playbook for the Event Ticket Booking System

You are a coding agent (Claude Code, Copilot agent, Cursor, etc.) building a screening-round
assessment. Read this whole file before writing any code. Follow it in order.

## 0. Non-negotiable rules (violating these can get the submission rejected)

1. **Strict TDD.** For every backend behaviour: write a failing test, commit it (RED), write the
   minimum code to pass, commit (GREEN), then clean up, commit (REFACTOR). Never commit
   implementation and its tests together in one commit for backend logic.
2. **Commit often, small, descriptive.** Conventional Commits: `test:`, `feat:`, `refactor:`,
   `fix:`, `docs:`, `chore:`.
3. **AI co-author trailer on EVERY commit where AI helped** (that is every commit you make).
   Leave a blank line after the body, then the trailer:

   ```
   feat: implement user registration endpoint

   Generated service/router boilerplate with AI, then added validation by hand.

   Co-authored-by: Claude <noreply@anthropic.com>
   ```
   Use the real name of the tool actually used (Copilot, Cursor, Claude Code, ChatGPT...).
4. **Do not touch `prompts/`** except to drop raw, unedited exports of each AI session in it.
   Never summarise, rewrite or reformat them. Redact only secrets, personal info and local paths.
5. **Fresh repo.** Do not copy code from other repositories or earlier katas.
6. **Never fabricate.** No fake test results, coverage numbers or screenshots. Paste real output.
7. **Secrets never committed.** `.env` is git-ignored; ship `.env.example` only.
8. Ask the human before deviating from the spec in `docs/SPEC.md` (the assessment PDF content).

## 1. Fixed stack

| Layer      | Choice |
|------------|--------|
| Backend    | Python 3.12, FastAPI, SQLAlchemy 2.x, Alembic, Pydantic v2 |
| Database   | PostgreSQL 16 (Docker Compose). Tests also run on real Postgres, no in-memory DB |
| Auth       | JWT (PyJWT), password hashing with `argon2-cffi` or `bcrypt` |
| Backend tests | pytest, pytest-cov, httpx `TestClient`, factory helpers |
| Frontend   | React 18 + Vite + TypeScript, Tailwind CSS, React Router, TanStack Query |
| Frontend tests | Vitest + React Testing Library + MSW |
| Tooling    | ruff, mypy (backend), eslint + prettier (frontend), GitHub Actions CI |

## 2. Repository layout

```
.
├── README.md
├── AGENTS.md
├── docker-compose.yml          # postgres (dev) + postgres (test)
├── .env.example
├── prompts/                    # raw AI chat exports, unedited
├── docs/
│   ├── SPEC.md                 # assessment text
│   ├── API.md
│   └── screenshots/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── core/               # config, security (JWT, hashing), deps
│   │   ├── db/                 # session, base, models
│   │   ├── models/             # User, Event, Booking
│   │   ├── schemas/            # Pydantic request/response models
│   │   ├── repositories/       # DB access only
│   │   ├── services/           # business rules (pure, unit-testable)
│   │   ├── routers/            # auth.py, events.py, bookings.py
│   │   └── errors.py           # domain exceptions + handlers
│   ├── alembic/
│   ├── tests/{unit,integration}/
│   ├── scripts/seed_admin.py
│   └── pyproject.toml
└── frontend/
    ├── src/{api,components,pages,hooks,context,types,test}/
    └── package.json
```

SOLID guidance: routers are thin, services hold business rules, repositories hold queries,
dependencies are injected via FastAPI `Depends` so services are testable with fakes.

## 3. Domain model

**User**: id (UUID), name, email (unique, lowercased), password_hash, role (`user` | `admin`), created_at.
Public registration always creates `role=user`. Admins are created via `scripts/seed_admin.py`
using env vars (never a request parameter).

**Event**: id (UUID), event_code (unique), name, venue, category (`concert|conference|sports|theatre`),
starts_at (timestamptz, UTC), ticket_price (`Numeric(10,2)`), seats_available (int, `CHECK >= 0`),
created_at, updated_at.

**Booking**: id (UUID), user_id (FK), event_id (FK), tickets (int, `CHECK >= 1`),
unit_price (Numeric, snapshot), total_price (Numeric = unit_price × tickets),
booked_at (timestamptz), status (`confirmed|cancelled`), cancelled_at (nullable).

## 4. API contract

All routes under `/api`. Everything except register/login requires `Authorization: Bearer <jwt>`.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | 201, duplicate email → 409 |
| POST | `/auth/login` | public | returns `{access_token, token_type, user}` |
| POST | `/events` | admin | duplicate `event_code` → 409 |
| GET | `/events` | auth | upcoming only (`starts_at > now`), ordered by date, paginated |
| GET | `/events/search` | auth | filters: `q` (name), `venue`, `category`, `date_from`, `date_to`, `price_min`, `price_max`. **Declare before `/events/{id}`** |
| PUT | `/events/{id}` | admin | duplicate code → 409; does not edit `seats_available` (use add-seats) |
| DELETE | `/events/{id}` | admin | 204; decide and document behaviour when bookings exist (recommended: 409 if confirmed bookings exist) |
| POST | `/events/{id}/book` | auth | body `{"tickets": n}` |
| POST | `/events/{id}/add-seats` | admin | body `{"seats": n}`, n ≥ 1 |
| GET | `/bookings/me` | auth | current user's bookings incl. event summary |
| POST | `/bookings/{id}/cancel` | auth (owner) | see rules |

### Error format (use everywhere)

```json
{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 3 seats left.", "details": {} } }
```

| Situation | Status | Code |
|---|---|---|
| Missing/invalid token | 401 | `UNAUTHORIZED` |
| Non-admin on admin route / cancelling someone else's booking | 403 | `FORBIDDEN` |
| Unknown event / booking | 404 | `NOT_FOUND` |
| Duplicate event code / duplicate email | 409 | `DUPLICATE_EVENT_CODE` / `DUPLICATE_EMAIL` |
| tickets not an int ≥ 1 (0, -1, 1.5, "a", null) | 422 | `INVALID_TICKET_COUNT` |
| tickets > seats available | 409 | `INSUFFICIENT_SEATS` |
| Booking an event that already started | 409 | `EVENT_ALREADY_STARTED` |
| Cancelling after start | 409 | `CANCELLATION_CLOSED` |
| Cancelling twice | 409 | `ALREADY_CANCELLED` |

## 5. Business rules (each one needs tests)

- Event code is unique; enforced by a DB unique constraint AND a service check, on create and update.
- Ticket count: whole number ≥ 1 and ≤ seats available. On any rejection, `seats_available` is unchanged.
- No booking of events whose `starts_at <= now`. Inject a clock (`Clock` dependency) so tests control "now".
- Booking snapshot: `unit_price` copied from the event at booking time; `total_price = unit_price × tickets`.
  Later price edits must not change existing bookings (test it).
- Cancellation: owner only, before event start, status → `cancelled`, tickets returned to
  `seats_available`, second cancel rejected.
- **Concurrency:** booking and cancelling run in one transaction with `SELECT ... FOR UPDATE` on the event row
  (or an atomic `UPDATE ... WHERE seats_available >= :n`). Write a test that fires parallel bookings and proves
  seats never go negative / oversell.

## 6. Phased build plan (follow in order, one phase = several RED/GREEN/REFACTOR cycles)

**Phase 1: Foundation**
1. `chore:` init repo, `.gitignore`, `docker-compose.yml`, `.env.example`, `pyproject.toml`, ruff, mypy, pytest config.
2. `chore:` FastAPI app skeleton + `/health`, test DB fixtures (transaction rollback per test or truncate), Alembic init.
3. `chore:` CI workflow (lint + tests + coverage for backend, lint + tests for frontend).

**Phase 2: Auth (TDD)**
- RED→GREEN: password hashing util; JWT create/verify (expiry, tampering); register (validation, dup email, role=user);
  login (wrong password, unknown email, token claims); `get_current_user` and `require_admin` dependencies.

**Phase 3: Events (TDD)**
- Create (admin only, unique code, validation: price ≥ 0, category enum, tz-aware future date).
- List upcoming; search (one test per filter, plus combined filters, plus empty result); update; delete; add-seats.

**Phase 4: Bookings (TDD)**
- Book: happy path, price snapshot, invalid counts table-driven (`0, -1, 1.5, "2", None`), exceeds seats, exactly all seats,
  sold out, past event, unauthenticated, unknown event.
- My bookings: only own, newest first.
- Cancel: happy path restores seats, not owner, twice, after start, unknown id.
- Concurrency test.

**Phase 5: Hardening**
- Global error handler matching §4, CORS config, OpenAPI tags/examples, seed script, Alembic migration review,
  DB indexes (`events.starts_at`, `events.category`, `bookings.user_id`).
- Coverage target: **≥ 90% overall, 100% on `services/`**. Generate HTML + terminal report for the README.

**Phase 6: Frontend (test-first for logic, then UI)**
- API client with token interceptor + 401 handling; `AuthContext`; protected and admin routes.
- Pages: Register, Login, Events dashboard (cards, filters, pagination, empty/loading/error states),
  Book modal (quantity stepper limited to seats left, live total), My Bookings (status badges, Cancel with confirm dialog),
  Admin panel (create/edit/delete event, add seats).
- Button rules: **Book disabled** when `seats_available === 0` (show "Sold out") or `starts_at <= now` (show "Started");
  **Cancel shown only** for `confirmed` bookings whose event has not started.
- Tests (Vitest + RTL + MSW): auth flow, disabled-button logic, booking modal validation, cancel visibility, admin gating.
- Design: clean modern look, responsive (mobile first), accessible (labels, focus states, aria on dialogs),
  toasts for success/error, skeleton loaders, dark mode optional.

**Phase 7: Docs & delivery**
- Fill the README (placeholders marked `TODO`), capture real screenshots into `docs/screenshots/`,
  paste real test + coverage output, export raw AI chats into `prompts/`.
- Optional: deploy (frontend on Vercel/Netlify, backend + Postgres on Render/Railway/Fly), add the live link.

## 7. Commit pattern to produce (example)

```
test: add failing test for booking more tickets than available   (RED)
feat: reject bookings that exceed seats available                (GREEN)
refactor: extract seat availability check into EventService      (REFACTOR)
```
Each carries the co-author trailer.

## 8. Definition of Done checklist

- [ ] All endpoints in §4 implemented with the error format
- [ ] Every business rule in §5 has at least one test, including edge cases
- [ ] Git history shows clear Red → Green → Refactor cycles
- [ ] Co-author trailer on every AI-assisted commit
- [ ] Coverage report ≥ 90% backend; frontend tests pass
- [ ] `docker compose up` + two commands bring up the whole app locally
- [ ] README complete: explanation, setup, screenshots, **My AI Usage**, test report
- [ ] `prompts/` contains raw, unedited exports of every AI session
- [ ] No secrets committed; `.env.example` present
- [ ] Repo is new, first commit dated after receiving the assessment

## 9. How to run this with an agent

Start the agent in an empty repo with this file at the root, then prompt phase by phase, e.g.:

> Read AGENTS.md fully. Execute Phase 1 only. Commit after each step using the commit and co-author rules. Stop and summarise when Phase 1 is done.

> Execute Phase 2 using strict TDD: show me the failing test first, commit RED, then implement, commit GREEN, then refactor.

Review each phase's diff yourself before moving on. You must be able to explain every line in the interview.
