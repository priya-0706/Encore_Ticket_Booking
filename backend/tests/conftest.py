import os
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.db.session import get_db
from app.main import app
from app.models.user import User

TEST_JWT_SECRET = "test-secret-for-security-tests-that-is-at-least-32-bytes"


@pytest.fixture(autouse=True)
def configured_jwt_secret(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    monkeypatch.setenv("JWT_SECRET", TEST_JWT_SECRET)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def db_session() -> Iterator[Session]:
    database_url = os.environ.get("TEST_DATABASE_URL")
    if not database_url:
        raise RuntimeError("TEST_DATABASE_URL must point to a PostgreSQL test database")
    if not database_url.startswith("postgresql+psycopg://"):
        raise RuntimeError("Tests require PostgreSQL using the psycopg driver")
    if database_url == os.environ.get("DATABASE_URL"):
        raise RuntimeError("TEST_DATABASE_URL must not point to the development database")

    engine = create_engine(database_url)
    try:
        User.metadata.create_all(engine)
        with engine.connect() as connection:
            transaction = connection.begin()
            session = Session(bind=connection, join_transaction_mode="create_savepoint")
            try:
                yield session
            finally:
                session.close()
                transaction.rollback()
    finally:
        User.metadata.drop_all(engine)
        engine.dispose()


@pytest.fixture
def client(db_session: Session) -> Iterator[TestClient]:
    app.dependency_overrides[get_db] = lambda: db_session
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        get_settings.cache_clear()


@pytest.fixture
def concurrent_client(db_session: Session) -> Iterator[TestClient]:
    database_url = os.environ["TEST_DATABASE_URL"]
    engine = create_engine(database_url)
    test_sessions = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def get_independent_db() -> Iterator[Session]:
        with test_sessions() as session:
            yield session

    app.dependency_overrides[get_db] = get_independent_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
        engine.dispose()
