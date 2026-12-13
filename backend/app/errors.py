"""Application error types and HTTP handlers."""

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class AppError(Exception):
    status_code = 500
    code = "INTERNAL_ERROR"
    message = "An unexpected error occurred."

    def __init__(
        self,
        message: str | None = None,
        details: dict[str, object] | None = None,
    ) -> None:
        if message is not None:
            self.message = message
        self.details = details or {}
        super().__init__(self.message)


class DuplicateEmailError(AppError):
    status_code = 409
    code = "DUPLICATE_EMAIL"
    message = "An account with this email already exists."


class UnauthorizedError(AppError):
    status_code = 401
    code = "UNAUTHORIZED"
    message = "Authentication is required or the credentials are invalid."


class ForbiddenError(AppError):
    status_code = 403
    code = "FORBIDDEN"
    message = "You do not have permission to perform this action."


class NotFoundError(AppError):
    status_code = 404
    code = "NOT_FOUND"
    message = "The requested resource was not found."


class DuplicateEventCodeError(AppError):
    status_code = 409
    code = "DUPLICATE_EVENT_CODE"
    message = "An event with this event code already exists."


class InvalidEventDateError(AppError):
    status_code = 422
    code = "INVALID_EVENT_DATE"
    message = "Event start time must be timezone-aware and in the future."


class EventAlreadyStartedError(AppError):
    status_code = 409
    code = "EVENT_ALREADY_STARTED"
    message = "This event has already started."


class InsufficientSeatsError(AppError):
    status_code = 409
    code = "INSUFFICIENT_SEATS"

    def __init__(self, available_seats: int) -> None:
        super().__init__(
            message=f"Only {available_seats} seats left.",
            details={"seats_available": available_seats},
        )


class CancellationClosedError(AppError):
    status_code = 409
    code = "CANCELLATION_CLOSED"
    message = "This booking can no longer be cancelled."


class AlreadyCancelledError(AppError):
    status_code = 409
    code = "ALREADY_CANCELLED"
    message = "This booking has already been cancelled."


class BookingNotPendingError(AppError):
    status_code = 409
    code = "BOOKING_NOT_PENDING"
    message = "Only pending bookings can be confirmed."


class EventHasBookingsError(AppError):
    status_code = 409
    code = "EVENT_HAS_BOOKINGS"
    message = "Events with booking records cannot be deleted."


async def app_error_handler(_: Request, error: Exception) -> JSONResponse:
    if not isinstance(error, AppError):
        raise TypeError("Application error handler received an unsupported exception")
    return JSONResponse(
        status_code=error.status_code,
        content={
            "error": {
                "code": error.code,
                "message": error.message,
                "details": error.details,
            }
        },
    )


async def request_validation_error_handler(
    _: Request,
    error: Exception,
) -> JSONResponse:
    if not isinstance(error, RequestValidationError):
        raise TypeError("Validation error handler received an unsupported exception")
    ticket_count_error = any(
        item["loc"][-1:] == ("tickets",) and item["loc"][0:1] == ("body",)
        for item in error.errors()
    )
    code = "INVALID_TICKET_COUNT" if ticket_count_error else "VALIDATION_ERROR"
    message = (
        "Ticket count must be a whole number of at least 1."
        if ticket_count_error
        else "Request validation failed."
    )
    details = {
        "errors": [
            {
                "field": ".".join(str(part) for part in item["loc"]),
                "message": item["msg"],
            }
            for item in error.errors()
        ]
    }
    return JSONResponse(
        status_code=422,
        content={"error": {"code": code, "message": message, "details": details}},
    )


async def http_exception_error_handler(
    _: Request,
    error: Exception,
) -> JSONResponse:
    if not isinstance(error, StarletteHTTPException):
        raise TypeError("HTTP error handler received an unsupported exception")
    errors = {
        401: ("UNAUTHORIZED", "Authentication is required."),
        403: ("FORBIDDEN", "You do not have permission to perform this action."),
        404: ("NOT_FOUND", "The requested resource was not found."),
    }
    code, message = errors.get(
        error.status_code,
        ("HTTP_ERROR", str(error.detail)),
    )
    return JSONResponse(
        status_code=error.status_code,
        content={"error": {"code": code, "message": message, "details": {}}},
        headers=error.headers,
    )
