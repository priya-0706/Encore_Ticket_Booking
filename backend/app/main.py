from fastapi import FastAPI

from app.errors import AppError, app_error_handler
from app.routers.auth import router as auth_router

app = FastAPI(title="Event Ticket Booking API")
app.add_exception_handler(AppError, app_error_handler)
app.include_router(auth_router, prefix="/api")


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
