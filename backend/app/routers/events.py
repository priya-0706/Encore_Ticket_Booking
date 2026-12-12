from datetime import datetime
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_admin
from app.db.session import get_db
from app.models.booking import Booking
from app.models.event import Event, EventCategory
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.schemas.bookings import BookingRequest, BookingResponse
from app.schemas.events import (
    AddSeatsRequest,
    EventCreate,
    EventListResponse,
    EventResponse,
    EventUpdate,
)
from app.services.booking_service import BookingService
from app.services.clock import SystemClock
from app.services.event_service import EventService

router = APIRouter(prefix="/events", tags=["events"])


def get_event_service(db: Session = Depends(get_db)) -> EventService:
    return EventService(EventRepository(db), SystemClock())


def get_booking_service(db: Session = Depends(get_db)) -> BookingService:
    return BookingService(BookingRepository(db), EventRepository(db), SystemClock())


@router.post("", response_model=EventResponse, status_code=201)
def create_event(
    request: EventCreate,
    _: User = Depends(require_admin),
    service: EventService = Depends(get_event_service),
) -> Event:
    return service.create(request)


@router.get("", response_model=EventListResponse)
def list_events(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _: User = Depends(get_current_user),
    service: EventService = Depends(get_event_service),
) -> EventListResponse:
    events, total = service.list_upcoming(page, page_size)
    return EventListResponse(items=events, total=total, page=page, page_size=page_size)


@router.get("/search", response_model=EventListResponse)
def search_events(
    q: str | None = None,
    venue: str | None = None,
    category: EventCategory | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    price_min: Decimal | None = Query(default=None, ge=0),
    price_max: Decimal | None = Query(default=None, ge=0),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _: User = Depends(get_current_user),
    service: EventService = Depends(get_event_service),
) -> EventListResponse:
    events, total = service.search(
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
    return EventListResponse(items=events, total=total, page=page, page_size=page_size)


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: UUID,
    request: EventUpdate,
    _: User = Depends(require_admin),
    service: EventService = Depends(get_event_service),
) -> Event:
    return service.update(event_id, request)


@router.delete("/{event_id}", status_code=204)
def delete_event(
    event_id: UUID,
    _: User = Depends(require_admin),
    service: EventService = Depends(get_event_service),
) -> Response:
    service.delete(event_id)
    return Response(status_code=204)


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_seats(
    event_id: UUID,
    request: AddSeatsRequest,
    _: User = Depends(require_admin),
    service: EventService = Depends(get_event_service),
) -> Event:
    return service.add_seats(event_id, request.seats)


@router.post("/{event_id}/book", response_model=BookingResponse, status_code=201)
def book_event(
    event_id: UUID,
    request: BookingRequest,
    current_user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
) -> Booking:
    return service.book(current_user.id, event_id, request.tickets)
