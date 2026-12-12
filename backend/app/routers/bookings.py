from uuid import UUID

from fastapi import APIRouter, Depends

from app.core.deps import get_current_user
from app.models.booking import Booking
from app.models.user import User
from app.routers.dependencies import get_booking_service
from app.schemas.bookings import BookingListResponse, BookingResponse
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["bookings"])


@router.get("/me", response_model=BookingListResponse)
def my_bookings(
    current_user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
) -> BookingListResponse:
    return BookingListResponse(items=service.list_for_user(current_user.id))


@router.post("/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: UUID,
    current_user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
) -> Booking:
    return service.cancel(booking_id, current_user.id)
