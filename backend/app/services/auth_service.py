from datetime import timedelta

from sqlalchemy.exc import IntegrityError

from app.core.config import Settings
from app.core.security import create_access_token, hash_password, verify_password
from app.errors import DuplicateEmailError, UnauthorizedError
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest


class AuthService:
    def __init__(self, users: UserRepository, settings: Settings) -> None:
        self.users = users
        self.settings = settings

    def register(self, request: RegisterRequest) -> User:
        email = str(request.email).strip().lower()
        if self.users.get_by_email(email) is not None:
            raise DuplicateEmailError()

        user = User(
            name=request.name.strip(),
            email=email,
            password_hash=hash_password(request.password),
            role=UserRole.USER,
        )
        try:
            return self.users.add(user)
        except IntegrityError as error:
            self.users.rollback()
            diagnostic = getattr(error.orig, "diag", None)
            if getattr(diagnostic, "constraint_name", None) == "uq_users_email":
                raise DuplicateEmailError() from error
            raise

    def login(self, request: LoginRequest) -> tuple[User, str]:
        email = str(request.email).strip().lower()
        user = self.users.get_by_email(email)
        if user is None or not verify_password(request.password, user.password_hash):
            raise UnauthorizedError()

        token = create_access_token(
            subject=str(user.id),
            role=user.role.value,
            secret_key=self.settings.jwt_signing_key,
            expires_delta=timedelta(minutes=self.settings.access_token_expire_minutes),
            algorithm=self.settings.jwt_algorithm,
        )
        return user, token
