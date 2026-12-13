from decimal import Decimal
from uuid import UUID

from app.errors import (
    AlreadyCancelledError,
    BookingNotPendingError,
    CancellationClosedError,
    EventAlreadyStartedError,
    ForbiddenError,
    InsufficientSeatsError,
    NotFoundError,
)
from app.models.booking import Booking, BookingStatus
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.services.clock import Clock


class BookingService:
    def __init__(
        self,
        bookings: BookingRepository,
        events: EventRepository,
        clock: Clock,
    ) -> None:
        self.bookings = bookings
        self.events = events
        self.clock = clock

    def book(self, user_id: UUID, event_id: UUID, tickets: int) -> Booking:
        event = self.events.get_for_update(event_id)
        if event is None:
            raise NotFoundError()

        now = self.clock.now()
        if event.starts_at <= now:
            raise EventAlreadyStartedError()
        if tickets > event.seats_available:
            raise InsufficientSeatsError(event.seats_available)

        unit_price: Decimal = event.ticket_price
        event.seats_available -= tickets
        booking = Booking(
            user_id=user_id,
            event_id=event.id,
            event=event,
            tickets=tickets,
            unit_price=unit_price,
            total_price=unit_price * tickets,
            booked_at=now,
            status=BookingStatus.PENDING,
        )
        return self.bookings.add(booking)

    def list_for_user(self, user_id: UUID) -> list[Booking]:
        return self.bookings.list_for_user(user_id)

    def list_all(self) -> list[Booking]:
        return self.bookings.list_all()

    def confirm(self, booking_id: UUID) -> Booking:
        booking = self.bookings.get_for_update(booking_id)
        if booking is None:
            raise NotFoundError()
        if booking.status != BookingStatus.PENDING:
            raise BookingNotPendingError()

        booking.status = BookingStatus.CONFIRMED
        return self.bookings.update(booking)

    def cancel(self, booking_id: UUID, user_id: UUID) -> Booking:
        booking = self.bookings.get_for_update(booking_id)
        if booking is None:
            raise NotFoundError()
        if booking.user_id != user_id:
            raise ForbiddenError()
        if booking.status == BookingStatus.CANCELLED:
            raise AlreadyCancelledError()

        event = self.events.get_for_update(booking.event_id)
        if event is None:
            raise NotFoundError()
        now = self.clock.now()
        if event.starts_at <= now:
            raise CancellationClosedError()

        booking.status = BookingStatus.CANCELLED
        booking.cancelled_at = now
        event.seats_available += booking.tickets
        return self.bookings.update(booking)
