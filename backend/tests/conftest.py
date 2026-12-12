import os
from collections.abc import Iterator

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session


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
        with engine.connect() as connection:
            transaction = connection.begin()
            session = Session(bind=connection, join_transaction_mode="create_savepoint")
            try:
                yield session
            finally:
                session.close()
                transaction.rollback()
    finally:
        engine.dispose()
