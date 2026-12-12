from datetime import timedelta
from uuid import uuid4

import pytest
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_admin
from app.core.security import create_access_token
from app.errors import ForbiddenError, UnauthorizedError
from app.models.user import User, UserRole

TEST_JWT_SECRET = "test-secret-for-security-tests-that-is-at-least-32-bytes"


def make_user(role: UserRole) -> User:
    return User(
        id=uuid4(),
        name="Test User",
        email=f"{role.value}@example.com",
        password_hash="not-used",
        role=role,
    )


def test_current_user_rejects_missing_token(db_session: Session) -> None:
    with pytest.raises(UnauthorizedError):
        get_current_user(token=None, db=db_session)


def test_current_user_loads_user_from_valid_token(db_session: Session) -> None:
    user = make_user(UserRole.USER)
    db_session.add(user)
    db_session.commit()
    token = create_access_token(
        subject=str(user.id),
        role=user.role.value,
        secret_key=TEST_JWT_SECRET,
        expires_delta=timedelta(minutes=5),
    )

    authenticated_user = get_current_user(token=token, db=db_session)

    assert authenticated_user.id == user.id


def test_require_admin_rejects_regular_user() -> None:
    user = make_user(UserRole.USER)

    with pytest.raises(ForbiddenError):
        require_admin(current_user=user)


def test_require_admin_allows_admin() -> None:
    user = make_user(UserRole.ADMIN)

    assert require_admin(current_user=user) is user
