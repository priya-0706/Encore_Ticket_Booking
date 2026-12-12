from datetime import UTC, datetime, timedelta
from decimal import Decimal
from types import SimpleNamespace
from uuid import uuid4

import pytest
from sqlalchemy.exc import IntegrityError

from app.core.config import Settings
from app.errors import (
    DuplicateEmailError,
    DuplicateEventCodeError,
    InvalidEventDateError,
    NotFoundError,
)
from app.models.event import Event, EventCategory
from app.models.user import User
from app.schemas.auth import RegisterRequest
from app.schemas.events import EventCreate, EventUpdate
from app.services.auth_service import AuthService
from app.services.event_service import EventService

NOW = datetime(2030, 1, 1, tzinfo=UTC)


def integrity_error(constraint: str) -> IntegrityError:
    original = SimpleNamespace(diag=SimpleNamespace(constraint_name=constraint))
    return IntegrityError("statement", {}, original)


class FakeUsers:
    def __init__(self, add_error: IntegrityError | None = None) -> None:
        self.add_error = add_error
        self.rollback_count = 0

    def get_by_email(self, email: str) -> None:
        return None

    def add(self, user: User) -> User:
        if self.add_error:
            raise self.add_error
        return user

    def rollback(self) -> None:
        self.rollback_count += 1


class FakeClock:
    def now(self) -> datetime:
        return NOW


class FakeEvents:
    def __init__(
        self,
        event: Event | None = None,
        add_error: IntegrityError | None = None,
        update_error: IntegrityError | None = None,
    ) -> None:
        self.event = event
        self.add_error = add_error
        self.update_error = update_error
        self.rollback_count = 0

    def get_by_code(self, event_code: str) -> None:
        return None

    def add(self, event: Event) -> Event:
        if self.add_error:
            raise self.add_error
        return event

    def get_by_id(self, event_id: object) -> Event | None:
        return self.event

    def update(self, event: Event) -> Event:
        if self.update_error:
            raise self.update_error
        return event

    def rollback(self) -> None:
        self.rollback_count += 1


def make_event() -> Event:
    return Event(
        id=uuid4(),
        event_code="FUTURE",
        name="Future show",
        venue="Main Hall",
        category=EventCategory.CONCERT,
        starts_at=NOW + timedelta(days=1),
        ticket_price=Decimal("25.00"),
        seats_available=10,
    )


def make_event_request() -> EventCreate:
    return EventCreate(
        event_code="FUTURE",
        name="Future show",
        venue="Main Hall",
        category=EventCategory.CONCERT,
        starts_at=NOW + timedelta(days=1),
        ticket_price=Decimal("25.00"),
        seats_available=10,
    )


def test_auth_service_maps_database_duplicate_email() -> None:
    users = FakeUsers(integrity_error("uq_users_email"))
    service = AuthService(
        users,  # type: ignore[arg-type]
        Settings(jwt_secret="test-secret-for-security-tests-that-is-at-least-32-bytes"),
    )

    with pytest.raises(DuplicateEmailError):
        service.register(
            RegisterRequest(name="Test User", email="test@example.com", password="long-password")
        )

    assert users.rollback_count == 1


def test_auth_service_reraises_unrelated_integrity_errors() -> None:
    users = FakeUsers(integrity_error("some_other_constraint"))
    service = AuthService(
        users,  # type: ignore[arg-type]
        Settings(jwt_secret="test-secret-for-security-tests-that-is-at-least-32-bytes"),
    )

    with pytest.raises(IntegrityError):
        service.register(
            RegisterRequest(name="Test User", email="test@example.com", password="long-password")
        )

    assert users.rollback_count == 1


@pytest.mark.parametrize(
    ("operation", "error"),
    [
        ("create", integrity_error("uq_events_event_code")),
        ("create", integrity_error("other_constraint")),
        ("update", integrity_error("uq_events_event_code")),
        ("update", integrity_error("other_constraint")),
    ],
)
def test_event_service_rolls_back_integrity_errors(
    operation: str,
    error: IntegrityError,
) -> None:
    event = make_event()
    events = FakeEvents(
        event=event,
        add_error=error if operation == "create" else None,
        update_error=error if operation == "update" else None,
    )
    service = EventService(events, FakeClock())  # type: ignore[arg-type]
    request = (
        make_event_request()
        if operation == "create"
        else EventUpdate(name="Updated name")
    )

    if error.orig.diag.constraint_name in {"uq_events_event_code"}:
        with pytest.raises(DuplicateEventCodeError):
            if operation == "create":
                service.create(request)  # type: ignore[arg-type]
            else:
                service.update(event.id, request)  # type: ignore[arg-type]
    else:
        with pytest.raises(IntegrityError):
            if operation == "create":
                service.create(request)  # type: ignore[arg-type]
            else:
                service.update(event.id, request)  # type: ignore[arg-type]

    assert events.rollback_count == 1


def test_event_service_rejects_naive_start_time_during_update() -> None:
    service = EventService(FakeEvents(event=make_event()), FakeClock())  # type: ignore[arg-type]

    with pytest.raises(InvalidEventDateError):
        service.update(
            uuid4(),
            EventUpdate(starts_at=datetime(2030, 1, 2)),
        )


def test_event_service_raises_not_found_for_missing_event() -> None:
    service = EventService(FakeEvents(), FakeClock())  # type: ignore[arg-type]

    with pytest.raises(NotFoundError):
        service.add_seats(uuid4(), 1)
