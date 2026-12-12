from datetime import timedelta

import pytest
from jwt import ExpiredSignatureError, InvalidTokenError

from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)

SECRET = "test-secret-for-security-tests-that-is-at-least-32-bytes"


def test_password_hash_is_argon2_and_verifies_password() -> None:
    hashed_password = hash_password("correct horse battery staple")

    assert hashed_password.startswith("$argon2id$")
    assert verify_password("correct horse battery staple", hashed_password)
    assert not verify_password("incorrect password", hashed_password)


def test_access_token_contains_subject_and_role() -> None:
    token = create_access_token(
        subject="user-123",
        role="user",
        secret_key=SECRET,
        expires_delta=timedelta(minutes=5),
    )

    claims = decode_access_token(token, secret_key=SECRET)

    assert claims["sub"] == "user-123"
    assert claims["role"] == "user"
    assert "exp" in claims


def test_expired_access_token_is_rejected() -> None:
    token = create_access_token(
        subject="user-123",
        role="user",
        secret_key=SECRET,
        expires_delta=timedelta(seconds=-1),
    )

    with pytest.raises(ExpiredSignatureError):
        decode_access_token(token, secret_key=SECRET)


def test_tampered_access_token_is_rejected() -> None:
    token = create_access_token(
        subject="user-123",
        role="user",
        secret_key=SECRET,
        expires_delta=timedelta(minutes=5),
    )
    header, payload, signature = token.split(".")
    replacement = "A" if signature[0] != "A" else "B"
    tampered_token = ".".join((header, payload, replacement + signature[1:]))

    with pytest.raises(InvalidTokenError):
        decode_access_token(tampered_token, secret_key=SECRET)
