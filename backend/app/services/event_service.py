from datetime import datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy.exc import IntegrityError

from app.errors import (
    DuplicateEventCodeError,
    EventHasBookingsError,
    InvalidEventDateError,
    NotFoundError,
)
from app.models.event import Event, EventCategory
from app.repositories.event_repository import EventRepository
from app.schemas.events import EventCreate, EventUpdate
from app.services.clock import Clock


class EventService:
    def __init__(self, events: EventRepository, clock: Clock) -> None:
        self.events = events
        self.clock = clock

    def create(self, request: EventCreate) -> Event:
        self._validate_start(request.starts_at)
        if self.events.get_by_code(request.event_code) is not None:
            raise DuplicateEventCodeError()

        event = Event(**request.model_dump())
        try:
            return self.events.add(event)
        except IntegrityError as error:
            self.events.rollback()
            diagnostic = getattr(error.orig, "diag", None)
            if getattr(diagnostic, "constraint_name", None) == "uq_events_event_code":
                raise DuplicateEventCodeError() from error
            raise

    def list_upcoming(self, page: int, page_size: int) -> tuple[list[Event], int]:
        return self.events.list_upcoming(self.clock.now(), page, page_size)

    def search(
        self,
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
        for date_filter in (date_from, date_to):
            if date_filter is not None:
                self._validate_timezone(date_filter)
        return self.events.search(
            now=self.clock.now(),
            page=page,
            page_size=page_size,
            q=q,
            venue=venue,
            category=category,
            date_from=date_from,
            date_to=date_to,
            price_min=price_min,
            price_max=price_max,
        )

    def update(self, event_id: UUID, request: EventUpdate) -> Event:
        event = self._get(event_id)
        changes = request.model_dump(exclude_unset=True, exclude_none=True)
        if "starts_at" in changes:
            self._validate_start(changes["starts_at"])
        if "event_code" in changes and changes["event_code"] != event.event_code:
            if self.events.get_by_code(changes["event_code"]) is not None:
                raise DuplicateEventCodeError()

        for field, value in changes.items():
            setattr(event, field, value)
        try:
            return self.events.update(event)
        except IntegrityError as error:
            self.events.rollback()
            diagnostic = getattr(error.orig, "diag", None)
            if getattr(diagnostic, "constraint_name", None) == "uq_events_event_code":
                raise DuplicateEventCodeError() from error
            raise

    def add_seats(self, event_id: UUID, seats: int) -> Event:
        event = self._get(event_id)
        event.seats_available += seats
        return self.events.update(event)

    def delete(self, event_id: UUID) -> None:
        event = self._get(event_id)
        if self.events.has_bookings(event_id):
            raise EventHasBookingsError()
        self.events.delete(event)

    def _get(self, event_id: UUID) -> Event:
        event = self.events.get_by_id(event_id)
        if event is None:
            raise NotFoundError()
        return event

    def _validate_start(self, starts_at: datetime) -> None:
        self._validate_timezone(starts_at)
        if starts_at <= self.clock.now():
            raise InvalidEventDateError()

    @staticmethod
    def _validate_timezone(value: datetime) -> None:
        if value.tzinfo is None or value.utcoffset() is None:
            raise InvalidEventDateError()
