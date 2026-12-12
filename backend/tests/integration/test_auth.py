from fastapi.testclient import TestClient
from jwt import decode

from app.main import app

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"


def register(client: TestClient, email: str = "noor@example.com") -> dict[str, str]:
    response = client.post(
        REGISTER_URL,
        json={
            "name": "Noor",
            "email": email,
            "password": "a-strong-password",
        },
    )
    assert response.status_code == 201
    return response.json()


def test_registration_normalizes_email_and_assigns_user_role() -> None:
    with TestClient(app) as client:
        response = client.post(
            REGISTER_URL,
            json={
                "name": "Noor",
                "email": "NOOR@EXAMPLE.COM",
                "password": "a-strong-password",
            },
        )

    assert response.status_code == 201
    assert response.json()["email"] == "noor@example.com"
    assert response.json()["role"] == "user"


def test_registration_rejects_duplicate_email() -> None:
    with TestClient(app) as client:
        register(client)
        response = client.post(
            REGISTER_URL,
            json={
                "name": "Another Noor",
                "email": "NOOR@example.com",
                "password": "another-strong-password",
            },
        )

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "DUPLICATE_EMAIL"


def test_login_returns_access_token_and_user() -> None:
    with TestClient(app) as client:
        user = register(client)
        response = client.post(
            LOGIN_URL,
            json={"email": "noor@example.com", "password": "a-strong-password"},
        )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["user"]["id"] == user["id"]
    claims = decode(body["access_token"], options={"verify_signature": False})
    assert claims["sub"] == user["id"]
    assert claims["role"] == "user"


def test_login_rejects_unknown_email_and_wrong_password() -> None:
    with TestClient(app) as client:
        register(client)
        unknown_email = client.post(
            LOGIN_URL,
            json={"email": "missing@example.com", "password": "a-strong-password"},
        )
        wrong_password = client.post(
            LOGIN_URL,
            json={"email": "noor@example.com", "password": "wrong-password"},
        )

    assert unknown_email.status_code == wrong_password.status_code == 401
    assert unknown_email.json()["error"]["code"] == "UNAUTHORIZED"
    assert wrong_password.json()["error"]["code"] == "UNAUTHORIZED"
