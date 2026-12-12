from app.core.config import get_settings
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository


def create_admin(users: UserRepository, email: str, password: str) -> bool:
    normalized_email = email.strip().lower()
    existing = users.get_by_email(normalized_email)
    if existing is not None:
        if existing.role != UserRole.ADMIN:
            raise RuntimeError(
                "ADMIN_EMAIL already belongs to a non-admin account; refusing promotion"
            )
        return False

    users.add(
        User(
            name="Administrator",
            email=normalized_email,
            password_hash=hash_password(password),
            role=UserRole.ADMIN,
        )
    )
    return True


def main() -> None:
    settings = get_settings()
    if settings.admin_email is None or settings.admin_password is None:
        raise RuntimeError("ADMIN_EMAIL and ADMIN_PASSWORD must be configured")

    email = str(settings.admin_email).strip().lower()
    with SessionLocal() as session:
        if not create_admin(
            UserRepository(session),
            email,
            settings.admin_password.get_secret_value(),
        ):
            print(f"Admin account already exists: {email}")
            return

    print(f"Created admin account: {email}")


if __name__ == "__main__":
    main()
