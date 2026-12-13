from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking


class BookingRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_for_update(self, booking_id: UUID) -> Booking | None:
        return self.session.scalar(
            select(Booking)
            .where(Booking.id == booking_id)
            .options(joinedload(Booking.event), joinedload(Booking.user))
            .with_for_update(of=Booking)
            .execution_options(populate_existing=True)
        )

    def add(self, booking: Booking) -> Booking:
        self.session.add(booking)
        self.session.commit()
        self.session.refresh(booking)
        return booking

    def update(self, booking: Booking) -> Booking:
        self.session.commit()
        self.session.refresh(booking)
        return booking

    def list_for_user(self, user_id: UUID) -> list[Booking]:
        statement = (
            select(Booking)
            .where(Booking.user_id == user_id)
            .options(joinedload(Booking.event))
            .order_by(Booking.booked_at.desc())
        )
        return list(self.session.scalars(statement))

    def list_all(self) -> list[Booking]:
        statement = (
            select(Booking)
            .options(joinedload(Booking.event), joinedload(Booking.user))
            .order_by(Booking.booked_at.desc())
        )
        return list(self.session.scalars(statement))
