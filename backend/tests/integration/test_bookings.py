import os
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core.security import create_access_token
from app.models.event import Event
from app.models.user import User, UserRole

TEST_JWT_SECRET = "test-secret-for-security-tests-that-is-at-least-32-bytes"
EVENTS_URL = "/api/events"


def create_user_token(
    client: TestClient,
    email: str,
    password: str = "strong-password-123",
) -> str:
    response = client.post(
        "/api/auth/register",
        json={"name": "Booking User", "email": email, "password": password},
    )
    assert response.status_code == 201
    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def admin_headers(db_session: Session) -> dict[str, str]:
    admin = User(
        name="Admin",
        email=f"{uuid4()}@example.com",
        password_hash="not-used",
        role=UserRole.ADMIN,
    )
    db_session.add(admin)
    db_session.commit()
    token = create_access_token(
        subject=str(admin.id),
        role=admin.role.value,
        secret_key=TEST_JWT_SECRET,
        expires_delta=timedelta(minutes=5),
    )
    return {"Authorization": f"Bearer {token}"}


def create_event(
    client: TestClient,
    headers: dict[str, str],
    seats: int = 5,
    price: str = "25.50",
) -> dict:
    response = client.post(
        EVENTS_URL,
        json={
            "event_code": str(uuid4()),
            "name": "Booking Concert",
            "venue": "North Hall",
            "category": "concert",
            "starts_at": (datetime.now(UTC) + timedelta(days=3)).isoformat(),
            "ticket_price": price,
            "seats_available": seats,
        },
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def book(
    client: TestClient,
    event_id: str,
    token: str,
    tickets: object = 1,
):
    return client.post(
        f"{EVENTS_URL}/{event_id}/book",
        json={"tickets": tickets},
        headers={"Authorization": f"Bearer {token}"},
    )


def available_seats(db_session: Session, event_id: str) -> int:
    db_session.expire_all()
    event = db_session.get(Event, UUID(event_id))
    assert event is not None
    return event.seats_available


def test_booking_decreases_seats_and_snapshots_price(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = admin_headers(db_session)
    event = create_event(client, admin, seats=5, price="25.50")
    token = create_user_token(client, "booker@example.com")

    response = book(client, event["id"], token, tickets=2)

    assert response.status_code == 201
    booking = response.json()
    assert booking["tickets"] == 2
    assert booking["unit_price"] == "25.50"
    assert booking["total_price"] == "51.00"
    assert booking["status"] == "confirmed"
    assert available_seats(db_session, event["id"]) == 3

    update = client.put(
        f"{EVENTS_URL}/{event['id']}",
        json={"ticket_price": "40.00"},
        headers=admin,
    )
    assert update.status_code == 200
    my_bookings = client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert my_bookings.json()["items"][0]["unit_price"] == "25.50"
    assert my_bookings.json()["items"][0]["total_price"] == "51.00"


@pytest.mark.parametrize("tickets", [0, -1, 1.5, "2", None])
def test_invalid_ticket_count_does_not_change_seats(
    client: TestClient,
    db_session: Session,
    tickets: object,
) -> None:
    admin = admin_headers(db_session)
    event = create_event(client, admin, seats=3)
    token = create_user_token(client, f"{uuid4()}@example.com")

    response = book(client, event["id"], token, tickets=tickets)

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_TICKET_COUNT"
    assert available_seats(db_session, event["id"]) == 3


def test_booking_more_than_available_is_rejected_without_changing_seats(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = admin_headers(db_session)
    event = create_event(client, admin, seats=3)
    token = create_user_token(client, "overbook@example.com")

    response = book(client, event["id"], token, tickets=4)

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "INSUFFICIENT_SEATS"
    assert available_seats(db_session, event["id"]) == 3


def test_booking_exactly_all_seats_then_sold_out_rejection(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = admin_headers(db_session)
    event = create_event(client, admin, seats=2)
    token = create_user_token(client, "soldout@example.com")

    first = book(client, event["id"], token, tickets=2)
    second = book(client, event["id"], token, tickets=1)

    assert first.status_code == 201
    assert available_seats(db_session, event["id"]) == 0
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "INSUFFICIENT_SEATS"
    assert available_seats(db_session, event["id"]) == 0


def test_started_event_cannot_be_booked(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = admin_headers(db_session)
    event = create_event(client, admin, seats=2)
    token = create_user_token(client, "past-event@example.com")
    record = db_session.get(Event, UUID(event["id"]))
    assert record is not None
    record.starts_at = datetime.now(UTC) - timedelta(seconds=1)
    db_session.commit()

    response = book(client, event["id"], token)

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "EVENT_ALREADY_STARTED"
    assert available_seats(db_session, event["id"]) == 2


def test_booking_requires_authentication_and_known_event(
    client: TestClient,
) -> None:
    unauthenticated = client.post(
        f"{EVENTS_URL}/{uuid4()}/book",
        json={"tickets": 1},
    )
    token = create_user_token(client, "unknown-event@example.com")
    unknown_event = book(client, str(uuid4()), token)

    assert unauthenticated.status_code == 401
    assert unauthenticated.json()["error"]["code"] == "UNAUTHORIZED"
    assert unknown_event.status_code == 404
    assert unknown_event.json()["error"]["code"] == "NOT_FOUND"


def test_my_bookings_returns_only_current_users_newest_first(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = admin_headers(db_session)
    first_event = create_event(client, admin)
    second_event = create_event(client, admin)
    first_token = create_user_token(client, "first-booker@example.com")
    second_token = create_user_token(client, "second-booker@example.com")
    book(client, first_event["id"], first_token)
    book(client, second_event["id"], first_token)
    book(client, first_event["id"], second_token)

    response = client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {first_token}"},
    )

    assert response.status_code == 200
    bookings = response.json()["items"]
    assert len(bookings) == 2
    assert all(booking["user_id"] == bookings[0]["user_id"] for booking in bookings)
    assert bookings[0]["booked_at"] >= bookings[1]["booked_at"]


def test_cancel_restores_seats_and_marks_booking_cancelled(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = admin_headers(db_session)
    event = create_event(client, admin, seats=4)
    token = create_user_token(client, "cancel-owner@example.com")
    booking = book(client, event["id"], token, tickets=2).json()

    response = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    assert available_seats(db_session, event["id"]) == 4


def test_only_booking_owner_can_cancel(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = admin_headers(db_session)
    event = create_event(client, admin)
    owner_token = create_user_token(client, "cancel-owner2@example.com")
    other_token = create_user_token(client, "other-owner@example.com")
    booking = book(client, event["id"], owner_token).json()

    response = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {other_token}"},
    )

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "FORBIDDEN"
    assert available_seats(db_session, event["id"]) == 4


def test_booking_cannot_be_cancelled_twice(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = admin_headers(db_session)
    event = create_event(client, admin)
    token = create_user_token(client, "double-cancel@example.com")
    booking = book(client, event["id"], token).json()
    url = f"/api/bookings/{booking['id']}/cancel"

    first = client.post(url, headers={"Authorization": f"Bearer {token}"})
    second = client.post(url, headers={"Authorization": f"Bearer {token}"})

    assert first.status_code == 200
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "ALREADY_CANCELLED"
    assert available_seats(db_session, event["id"]) == 5


def test_cancellation_after_event_start_is_rejected(
    client: TestClient,
    db_session: Session,
) -> None:
    admin = admin_headers(db_session)
    event = create_event(client, admin, seats=4)
    token = create_user_token(client, "late-cancel@example.com")
    booking = book(client, event["id"], token, tickets=2).json()
    record = db_session.get(Event, UUID(event["id"]))
    assert record is not None
    record.starts_at = datetime.now(UTC) - timedelta(seconds=1)
    db_session.commit()

    response = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "CANCELLATION_CLOSED"
    assert available_seats(db_session, event["id"]) == 2


def test_cancel_unknown_booking_returns_not_found(
    client: TestClient,
) -> None:
    token = create_user_token(client, "missing-booking@example.com")

    response = client.post(
        f"/api/bookings/{uuid4()}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"


def test_parallel_bookings_never_oversell(
    concurrent_client: TestClient,
    db_session: Session,
) -> None:
    engine = create_engine(os.environ["TEST_DATABASE_URL"])
    try:
        with Session(engine) as session:
            admin = User(
                name="Concurrent Admin",
                email=f"{uuid4()}@example.com",
                password_hash="not-used",
                role=UserRole.ADMIN,
            )
            session.add(admin)
            session.commit()
            admin_token = create_access_token(
                subject=str(admin.id),
                role=admin.role.value,
                secret_key=TEST_JWT_SECRET,
                expires_delta=timedelta(minutes=5),
            )
    finally:
        engine.dispose()

    admin_headers_value = {"Authorization": f"Bearer {admin_token}"}
    event = create_event(concurrent_client, admin_headers_value, seats=4)
    user_token = create_user_token(concurrent_client, "parallel-booker@example.com")

    def make_request(_: int):
        return book(concurrent_client, event["id"], user_token)

    with ThreadPoolExecutor(max_workers=10) as executor:
        responses = list(executor.map(make_request, range(10)))

    successes = [response for response in responses if response.status_code == 201]
    rejected = [response for response in responses if response.status_code == 409]

    assert len(successes) == 4
    assert len(rejected) == 6
    assert available_seats(db_session, event["id"]) == 0
