from datetime import UTC, datetime, timedelta
from urllib.parse import urlencode
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import create_access_token
from app.models.event import Event, EventCategory
from app.models.user import User, UserRole

TEST_JWT_SECRET = "test-secret-for-security-tests-that-is-at-least-32-bytes"
EVENTS_URL = "/api/events"


def headers_for_role(db_session: Session, role: UserRole) -> dict[str, str]:
    user = User(
        name="Test User",
        email=f"{uuid4()}@example.com",
        password_hash="not-used",
        role=role,
    )
    db_session.add(user)
    db_session.commit()
    token = create_access_token(
        subject=str(user.id),
        role=user.role.value,
        secret_key=TEST_JWT_SECRET,
        expires_delta=timedelta(minutes=5),
    )
    return {"Authorization": f"Bearer {token}"}


def event_payload(event_code: str = "EVT-001", **updates: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "event_code": event_code,
        "name": "Summer Concert",
        "venue": "North Hall",
        "category": "concert",
        "starts_at": (datetime.now(UTC) + timedelta(days=30)).isoformat(),
        "ticket_price": "45.00",
        "seats_available": 10,
    }
    payload.update(updates)
    return payload


def create_event(client: TestClient, headers: dict[str, str], **updates: object) -> dict:
    response = client.post(EVENTS_URL, json=event_payload(**updates), headers=headers)
    assert response.status_code == 201
    return response.json()


def test_admin_can_create_event(client: TestClient, db_session: Session) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)

    response = client.post(EVENTS_URL, json=event_payload(), headers=headers)

    assert response.status_code == 201
    assert response.json()["event_code"] == "EVT-001"
    assert response.json()["seats_available"] == 10


def test_duplicate_event_code_is_rejected(client: TestClient, db_session: Session) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)
    create_event(client, headers)

    response = client.post(EVENTS_URL, json=event_payload(), headers=headers)

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "DUPLICATE_EVENT_CODE"


def test_regular_user_cannot_create_event(client: TestClient, db_session: Session) -> None:
    headers = headers_for_role(db_session, UserRole.USER)

    response = client.post(EVENTS_URL, json=event_payload(), headers=headers)

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "FORBIDDEN"


def test_list_returns_paginated_upcoming_events(
    client: TestClient,
    db_session: Session,
) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)
    db_session.add(
        Event(
            event_code="PAST",
            name="Past Event",
            venue="Old Hall",
            category=EventCategory.CONCERT,
            starts_at=datetime(2020, 1, 1, tzinfo=UTC),
            ticket_price="10.00",
            seats_available=2,
        )
    )
    db_session.commit()
    create_event(client, headers, event_code="EVT-001")
    create_event(client, headers, event_code="EVT-002", starts_at="2030-06-02T18:00:00+00:00")

    response = client.get(f"{EVENTS_URL}?page=1&page_size=1", headers=headers)

    assert response.status_code == 200
    assert response.json()["total"] == 2
    assert response.json()["page"] == 1
    assert len(response.json()["items"]) == 1


def test_list_requires_authentication(client: TestClient) -> None:
    response = client.get(EVENTS_URL)

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "UNAUTHORIZED"


def test_search_applies_combined_filters(client: TestClient, db_session: Session) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)
    create_event(
        client,
        headers,
        event_code="MATCH",
        name="Evening Jazz",
        venue="Blue Hall",
        category="concert",
        starts_at="2030-06-01T20:00:00+00:00",
        ticket_price="35.00",
    )
    create_event(
        client,
        headers,
        event_code="OTHER",
        name="Morning Talk",
        venue="Red Hall",
        category="conference",
        starts_at="2030-06-01T09:00:00+00:00",
        ticket_price="20.00",
    )

    response = client.get(
        f"{EVENTS_URL}/search?q=jazz&venue=Blue&category=concert"
        "&date_from=2030-06-01T00:00:00Z&date_to=2030-06-02T00:00:00Z"
        "&price_min=30&price_max=40",
        headers=headers,
    )

    assert response.status_code == 200
    assert [event["event_code"] for event in response.json()["items"]] == ["MATCH"]


@pytest.mark.parametrize(
    ("filters", "expected_code"),
    [
        ({"q": "jazz"}, "MATCH"),
        ({"venue": "Blue"}, "MATCH"),
        ({"category": "concert"}, "MATCH"),
        ({"date_from": "2030-06-02T00:00:00Z"}, "LATER"),
        ({"date_to": "2030-06-02T00:00:00Z"}, "MATCH"),
        ({"price_min": "30"}, "MATCH"),
        ({"price_max": "30"}, "LATER"),
    ],
)
def test_search_supports_each_filter(
    client: TestClient,
    db_session: Session,
    filters: dict[str, str],
    expected_code: str,
) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)
    create_event(
        client,
        headers,
        event_code="MATCH",
        name="Evening Jazz",
        venue="Blue Hall",
        category="concert",
        starts_at="2030-06-01T20:00:00+00:00",
        ticket_price="35.00",
    )
    create_event(
        client,
        headers,
        event_code="LATER",
        name="Morning Talk",
        venue="Red Hall",
        category="conference",
        starts_at="2030-06-03T09:00:00+00:00",
        ticket_price="20.00",
    )

    response = client.get(
        f"{EVENTS_URL}/search?{urlencode(filters)}",
        headers=headers,
    )

    assert response.status_code == 200
    assert [event["event_code"] for event in response.json()["items"]] == [expected_code]


@pytest.mark.parametrize(
    "starts_at",
    ["2020-01-01T00:00:00+00:00", "2030-06-01T00:00:00"],
)
def test_create_rejects_past_or_timezone_naive_start(
    client: TestClient,
    db_session: Session,
    starts_at: str,
) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)

    response = client.post(
        EVENTS_URL,
        json=event_payload(starts_at=starts_at),
        headers=headers,
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INVALID_EVENT_DATE"


@pytest.mark.parametrize(
    "updates",
    [
        {"ticket_price": "-1.00"},
        {"category": "festival"},
        {"seats_available": -1},
    ],
)
def test_create_rejects_invalid_price_category_or_seat_count(
    client: TestClient,
    db_session: Session,
    updates: dict[str, object],
) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)

    response = client.post(EVENTS_URL, json=event_payload(**updates), headers=headers)

    assert response.status_code == 422


def test_update_event_preserves_seat_inventory(client: TestClient, db_session: Session) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)
    event = create_event(client, headers)

    response = client.put(
        f"{EVENTS_URL}/{event['id']}",
        json={"name": "Updated Concert", "ticket_price": "50.00"},
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Concert"
    assert response.json()["ticket_price"] == "50.00"
    assert response.json()["seats_available"] == 10


def test_update_rejects_duplicate_event_code(client: TestClient, db_session: Session) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)
    event = create_event(client, headers, event_code="EVT-001")
    create_event(client, headers, event_code="EVT-002")

    response = client.put(
        f"{EVENTS_URL}/{event['id']}",
        json={"event_code": "EVT-002"},
        headers=headers,
    )

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "DUPLICATE_EVENT_CODE"


def test_add_seats_increases_inventory(client: TestClient, db_session: Session) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)
    event = create_event(client, headers)

    response = client.post(
        f"{EVENTS_URL}/{event['id']}/add-seats",
        json={"seats": 5},
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["seats_available"] == 15


def test_delete_event_returns_no_content(client: TestClient, db_session: Session) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)
    event = create_event(client, headers)

    response = client.delete(f"{EVENTS_URL}/{event['id']}", headers=headers)

    assert response.status_code == 204


def test_delete_event_with_booking_records_returns_conflict(
    client: TestClient,
    db_session: Session,
) -> None:
    headers = headers_for_role(db_session, UserRole.ADMIN)
    event = create_event(client, headers)
    registration = client.post(
        "/api/auth/register",
        json={
            "name": "Booking User",
            "email": "event-delete-booker@example.com",
            "password": "strong-password-123",
        },
    )
    assert registration.status_code == 201
    login = client.post(
        "/api/auth/login",
        json={
            "email": "event-delete-booker@example.com",
            "password": "strong-password-123",
        },
    )
    booking = client.post(
        f"{EVENTS_URL}/{event['id']}/book",
        json={"tickets": 1},
        headers={"Authorization": f"Bearer {login.json()['access_token']}"},
    )
    assert booking.status_code == 201

    response = client.delete(f"{EVENTS_URL}/{event['id']}", headers=headers)

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "EVENT_HAS_BOOKINGS"
