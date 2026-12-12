from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.event import Event, EventCategory


class EventRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_by_id(self, event_id: UUID) -> Event | None:
        return self.session.get(Event, event_id)

    def get_for_update(self, event_id: UUID) -> Event | None:
        return self.session.scalar(
            select(Event)
            .where(Event.id == event_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )

    def get_by_code(self, event_code: str) -> Event | None:
        return self.session.scalar(select(Event).where(Event.event_code == event_code))

    def add(self, event: Event) -> Event:
        self.session.add(event)
        self.session.commit()
        self.session.refresh(event)
        return event

    def update(self, event: Event) -> Event:
        self.session.commit()
        self.session.refresh(event)
        return event

    def delete(self, event: Event) -> None:
        self.session.delete(event)
        self.session.commit()

    def has_bookings(self, event_id: UUID) -> bool:
        count = self.session.scalar(
            select(func.count()).select_from(Booking).where(Booking.event_id == event_id)
        )
        return bool(count)

    def rollback(self) -> None:
        self.session.rollback()

    def list_upcoming(
        self,
        now: datetime,
        page: int,
        page_size: int,
    ) -> tuple[list[Event], int]:
        statement = select(Event).where(Event.starts_at > now)
        return self._page(statement, page, page_size)

    def search(
        self,
        now: datetime,
        page: int,
        page_size: int,
        q: str | None,
        venue: str | None,
        category: EventCategory | None,
        date_from: datetime | None,
        date_to: datetime | None,
        price_min: Decimal | None,
        price_max: Decimal | None,
    ) -> tuple[list[Event], int]:
        statement = select(Event).where(Event.starts_at > now)
        if q:
            statement = statement.where(Event.name.ilike(f"%{q}%"))
        if venue:
            statement = statement.where(Event.venue.ilike(f"%{venue}%"))
        if category:
            statement = statement.where(Event.category == category)
        if date_from:
            statement = statement.where(Event.starts_at >= date_from)
        if date_to:
            statement = statement.where(Event.starts_at <= date_to)
        if price_min is not None:
            statement = statement.where(Event.ticket_price >= price_min)
        if price_max is not None:
            statement = statement.where(Event.ticket_price <= price_max)

        return self._page(statement, page, page_size)

    def _page(
        self,
        statement: Select[Event],
        page: int,
        page_size: int,
    ) -> tuple[list[Event], int]:
        total = self.session.scalar(select(func.count()).select_from(statement.subquery())) or 0
        events = list(
            self.session.scalars(
                statement.order_by(Event.starts_at).offset((page - 1) * page_size).limit(page_size)
            )
        )
        return events, total
