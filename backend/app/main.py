from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import get_settings
from app.errors import (
    AppError,
    app_error_handler,
    http_exception_error_handler,
    request_validation_error_handler,
)
from app.routers.auth import router as auth_router
from app.routers.bookings import router as bookings_router
from app.routers.events import router as events_router

app = FastAPI(
    title="Event Ticket Booking API",
    version="0.1.0",
    openapi_tags=[
        {"name": "health", "description": "Service health checks."},
        {"name": "auth", "description": "Account registration and login."},
        {"name": "events", "description": "Event discovery and administration."},
        {"name": "bookings", "description": "Ticket booking and cancellation."},
    ],
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)
app.add_exception_handler(AppError, app_error_handler)
app.add_exception_handler(RequestValidationError, request_validation_error_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_error_handler)
app.include_router(auth_router, prefix="/api")
app.include_router(events_router, prefix="/api")
app.include_router(bookings_router, prefix="/api")


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
