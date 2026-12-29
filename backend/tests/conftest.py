from datetime import datetime, timedelta, timezone

import pytest

from app import create_app
from app.extensions import db as _db
from app.models.auth_session import AuthSession
from app.models.user import User, UserRole
from app.security.passwords import hash_password
from app.security.rate_limit import rate_limiter


@pytest.fixture
def app():
    rate_limiter.reset()
    application = create_app("testing")
    with application.app_context():
        _db.create_all()
        yield application
        _db.session.remove()
        _db.drop_all()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def db_session(app):
    with app.app_context():
        yield _db.session


def make_user(email: str, password: str, role: UserRole, full_name: str = "Test User", is_active: bool = True) -> User:
    user = User(
        full_name=full_name,
        email=email.lower(),
        password_hash=hash_password(password),
        role=role,
        department="IT",
        job_title="Engineer",
        is_active=is_active,
    )
    _db.session.add(user)
    _db.session.commit()
    return user


def login_as(client, email: str, password: str) -> dict:
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.get_json()
    return resp.get_json()["data"]


def expire_latest_session(user_id: str) -> None:
    session = (
        _db.session.query(AuthSession)
        .filter(AuthSession.user_id == user_id)
        .order_by(AuthSession.created_at.desc())
        .first()
    )
    assert session is not None
    session.expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
    _db.session.commit()
