from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StrictInt

from app.models.booking import BookingStatus
from app.models.event import EventCategory


class BookingRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tickets: StrictInt = Field(ge=1)


class EventSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    event_code: str
    name: str
    venue: str
    category: EventCategory
    starts_at: datetime


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    event_id: UUID
    tickets: int
    unit_price: Decimal
    total_price: Decimal
    booked_at: datetime
    status: BookingStatus
    cancelled_at: datetime | None
    event: EventSummaryResponse


class BookingListResponse(BaseModel):
    items: list[BookingResponse]


class BookingCustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    email: str


class AdminBookingResponse(BookingResponse):
    customer: BookingCustomerResponse = Field(validation_alias="user")


class AdminBookingListResponse(BaseModel):
    items: list[AdminBookingResponse]
