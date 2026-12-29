from app.models.user import UserRole
from tests.conftest import expire_latest_session, login_as, make_user


def test_register_login_me_logout(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Samira Patel",
            "email": "samira@example.com",
            "password": "Password123",
            "department": "Engineering",
            "job_title": "Developer",
        },
    )
    assert reg.status_code == 201
    body = reg.get_json()
    assert body["success"] is True
    assert body["data"]["user"]["role"] == "REQUESTER"
    assert "password_hash" not in body["data"]["user"]

    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.get_json()["data"]["user"]["email"] == "samira@example.com"

    logout = client.post("/api/v1/auth/logout")
    assert logout.status_code == 200

    me_after = client.get("/api/v1/auth/me")
    assert me_after.status_code == 401


def test_duplicate_email_rejected(client):
    make_user("dup@example.com", "Password123", UserRole.REQUESTER)
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Duplicate User",
            "email": "dup@example.com",
            "password": "Password123",
        },
    )
    assert resp.status_code == 409
    assert resp.get_json()["success"] is False


def test_wrong_password_and_inactive_account(client):
    make_user("active@example.com", "Password123", UserRole.REQUESTER, is_active=True)
    make_user("inactive@example.com", "Password123", UserRole.REQUESTER, is_active=False)

    bad = client.post(
        "/api/v1/auth/login", json={"email": "active@example.com", "password": "WrongPassword9"}
    )
    assert bad.status_code == 401

    inactive = client.post(
        "/api/v1/auth/login", json={"email": "inactive@example.com", "password": "Password123"}
    )
    assert inactive.status_code == 403


def test_expired_session_rejected(client, app):
    with app.app_context():
        user = make_user("exp@example.com", "Password123", UserRole.REQUESTER)
        user_id = user.id

    login_as(client, "exp@example.com", "Password123")
    with app.app_context():
        expire_latest_session(user_id)

    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 401


def test_unauthenticated_protected_route_returns_401(client):
    resp = client.get("/api/v1/tickets")
    assert resp.status_code == 401
