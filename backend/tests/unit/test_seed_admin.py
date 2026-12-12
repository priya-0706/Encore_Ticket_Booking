from unittest.mock import Mock
from uuid import uuid4

import pytest

from app.core.security import verify_password
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository
from scripts.seed_admin import create_admin


def test_create_admin_persists_hashed_admin_credentials() -> None:
    repository = Mock(spec=UserRepository)
    repository.get_by_email.return_value = None
    email = "ADMIN@example.com"

    created = create_admin(repository, email, "a-secure-seed-password")

    assert created is True
    admin = repository.add.call_args.args[0]
    assert isinstance(admin, User)
    assert admin.email == "admin@example.com"
    assert admin.role == UserRole.ADMIN
    assert verify_password("a-secure-seed-password", admin.password_hash)


def test_create_admin_is_idempotent_for_existing_admin() -> None:
    repository = Mock(spec=UserRepository)
    repository.get_by_email.return_value = User(
        id=uuid4(),
        name="Existing Admin",
        email="admin@example.com",
        password_hash="existing-hash",
        role=UserRole.ADMIN,
    )

    created = create_admin(repository, "admin@example.com", "password")

    assert created is False
    repository.add.assert_not_called()


def test_create_admin_refuses_to_promote_existing_user() -> None:
    repository = Mock(spec=UserRepository)
    repository.get_by_email.return_value = User(
        id=uuid4(),
        name="Existing User",
        email="user@example.com",
        password_hash="existing-hash",
        role=UserRole.USER,
    )

    with pytest.raises(RuntimeError, match="refusing promotion"):
        create_admin(repository, "user@example.com", "password")

    repository.add.assert_not_called()
