# API Contract

All API paths are under `/api`. Endpoints require a bearer JWT unless marked public.
Errors use `{ "error": { "code": "...", "message": "...", "details": {} } }`.

| Method | Path | Access | Contract |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a user with the `user` role; duplicate email returns 409. |
| POST | `/auth/login` | Public | Return `access_token`, `token_type`, and public user data. |
| POST | `/events` | Admin | Create event; duplicate event code returns 409. |
| GET | `/events` | Authenticated | List upcoming events ordered by start time, paginated. |
| GET | `/events/search` | Authenticated | Filter by name, venue, category, date range, and price range. |
| PUT | `/events/{id}` | Admin | Update event details, excluding seat count. |
| DELETE | `/events/{id}` | Admin | Delete event; return 409 while confirmed bookings exist. |
| POST | `/events/{id}/book` | Authenticated | Book a positive whole number of tickets. |
| POST | `/events/{id}/add-seats` | Admin | Add one or more seats. |
| GET | `/bookings/me` | Authenticated | List the current user's bookings with event summaries. |
| POST | `/bookings/{id}/cancel` | Owner | Cancel before the event starts; return seats to inventory. |

## Error mapping

| Condition | Status | Code |
|---|---:|---|
| Missing or invalid token | 401 | `UNAUTHORIZED` |
| Insufficient permissions | 403 | `FORBIDDEN` |
| Missing event or booking | 404 | `NOT_FOUND` |
| Duplicate email or event code | 409 | `DUPLICATE_EMAIL` / `DUPLICATE_EVENT_CODE` |
| Invalid ticket count | 422 | `INVALID_TICKET_COUNT` |
| More tickets than available seats | 409 | `INSUFFICIENT_SEATS` |
| Event has started | 409 | `EVENT_ALREADY_STARTED` |
| Cancellation after start | 409 | `CANCELLATION_CLOSED` |
| Booking already cancelled | 409 | `ALREADY_CANCELLED` |
