"""Application error types and HTTP handlers."""

from fastapi import Request
from fastapi.responses import JSONResponse


class AppError(Exception):
    status_code = 500
    code = "INTERNAL_ERROR"
    message = "An unexpected error occurred."

    def __init__(self) -> None:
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


async def app_error_handler(_: Request, error: Exception) -> JSONResponse:
    if not isinstance(error, AppError):
        raise TypeError("Application error handler received an unsupported exception")
    return JSONResponse(
        status_code=error.status_code,
        content={
            "error": {
                "code": error.code,
                "message": error.message,
                "details": {},
            }
        },
    )
