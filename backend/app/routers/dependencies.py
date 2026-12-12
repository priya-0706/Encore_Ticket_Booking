from fastapi import Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.services.booking_service import BookingService
from app.services.clock import Clock, get_clock
from app.services.event_service import EventService


def get_event_service(
    db: Session = Depends(get_db),
    clock: Clock = Depends(get_clock),
) -> EventService:
    return EventService(EventRepository(db), clock)


def get_booking_service(
    db: Session = Depends(get_db),
    clock: Clock = Depends(get_clock),
) -> BookingService:
    return BookingService(BookingRepository(db), EventRepository(db), clock)
