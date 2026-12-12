"""Authentication and authorization dependencies."""

from typing import Annotated
from uuid import UUID

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from jwt import InvalidTokenError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import decode_access_token
from app.db.session import get_db
from app.errors import ForbiddenError, UnauthorizedError
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


def get_current_user(
    token: Annotated[str | None, Depends(oauth2_scheme)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if token is None:
        raise UnauthorizedError()

    settings = get_settings()
    try:
        claims = decode_access_token(
            token,
            secret_key=settings.jwt_signing_key,
            algorithm=settings.jwt_algorithm,
        )
        subject = claims.get("sub")
        if not isinstance(subject, str):
            raise UnauthorizedError()
        user_id = UUID(subject)
    except (InvalidTokenError, ValueError) as error:
        raise UnauthorizedError() from error

    user = UserRepository(db).get_by_id(user_id)
    if user is None:
        raise UnauthorizedError()
    return user


def require_admin(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    if current_user.role != UserRole.ADMIN:
        raise ForbiddenError()
    return current_user
