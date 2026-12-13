"""Seed the local database with upcoming sample events."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

from app.db.session import SessionLocal
from app.models.event import Event, EventCategory
from app.repositories.event_repository import EventRepository

SAMPLE_EVENTS = (
    (
        "SAMPLE-CONCERT",
        "Midnight in Bloom",
        "The Glasshouse",
        EventCategory.CONCERT,
        "39.00",
        180,
        7,
    ),
    (
        "SAMPLE-JAZZ",
        "Blue Hour Sessions",
        "Riverside Room",
        EventCategory.CONCERT,
        "28.00",
        120,
        12,
    ),
    (
        "SAMPLE-TECH",
        "Ideas in Motion",
        "Northstar Convention Hall",
        EventCategory.CONFERENCE,
        "75.00",
        300,
        18,
    ),
    (
        "SAMPLE-SPORT",
        "City Lights Derby",
        "Harbor Stadium",
        EventCategory.SPORTS,
        "52.00",
        240,
        24,
    ),
    (
        "SAMPLE-THEATRE",
        "The Last Encore",
        "Orchard Theatre",
        EventCategory.THEATRE,
        "44.00",
        90,
        31,
    ),
    (
        "SAMPLE-FESTIVAL",
        "Summer Sound Garden",
        "Meadow Park",
        EventCategory.CONCERT,
        "65.00",
        500,
        40,
    ),
)


def main() -> None:
    now = datetime.now(UTC)
    created = 0
    with SessionLocal() as session:
        repository = EventRepository(session)
        for code, name, venue, category, price, seats, days_ahead in SAMPLE_EVENTS:
            if repository.get_by_code(code) is not None:
                continue
            repository.add(
                Event(
                    event_code=code,
                    name=name,
                    venue=venue,
                    category=category,
                    starts_at=(now + timedelta(days=days_ahead)).replace(
                        hour=19, minute=0, second=0, microsecond=0
                    ),
                    ticket_price=Decimal(price),
                    seats_available=seats,
                )
            )
            created += 1
    print(f"Created {created} sample event(s).")


if __name__ == "__main__":
    main()
