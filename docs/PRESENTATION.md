# Presentation notes

The local PostgreSQL development database is populated with fictional event data for a demo. Keep
the backend and frontend running, then open `http://localhost:5173`.

## Event catalog

All listed events are upcoming and scheduled for 7:00 PM in the local browser timezone.

| Event | Category | Venue | Date | Price | Available seats |
|---|---|---|---|---:|---:|
| Blue Hall Jazz Sessions | Concert | Blue Hall | Jan 15, 2027 | $35.00 | 100 |
| Moonlit Garden Sessions | Concert | Riverside Amphitheatre | Jan 26, 2027 | $48.00 | 120 |
| Design Futures Summit | Conference | Foundry Convention Hall | Feb 20, 2027 | $89.00 | 240 |
| River City Derby | Sports | Harbor Stadium | Mar 7, 2027 | $65.00 | 180 |
| The Paper Moon | Theatre | Grand Lantern Theatre | Mar 22, 2027 | $42.00 | 90 |
| Sound Orchard | Concert | Meadow Park | Apr 11, 2027 | $55.00 | 150 |

The existing admin account has a confirmed two-ticket booking for Blue Hall Jazz Sessions
($70.00 total), so the My Bookings page also has sample data.

## Suggested walkthrough

1. Sign in as the admin using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the root `.env`.
2. Show event discovery and search across the seeded categories and venues.
3. Open **Manage events** to demonstrate creating, editing, deleting, and adding seats.
4. Open **My bookings** to show the existing booking, its ticket count, total, and cancellation
   action.
5. To demonstrate the regular-user role, sign out, register a new account, and book two tickets for
   Moonlit Garden Sessions. The dialog should show a $96.00 total; the booking then appears in that
   user's booking history.

Registration always creates a regular user; admin privileges come only from the seeded admin
account. The demo events are local development data, not a production catalog. They persist in the
`postgres_data` volume unless that volume is explicitly removed.
