from datetime import datetime, timezone

from flask import current_app

from app.errors.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.extensions import db
from app.models.auth_session import AuthSession
from app.models.user import User, UserRole
from app.security.passwords import hash_password, verify_password
from app.security.tokens import generate_csrf_token, generate_opaque_token, hash_session_token


def register_user(data: dict[str, str]) -> User:
    existing = db.session.query(User).filter(User.email == data["email"]).first()
    if existing:
        raise ConflictError("An account with this email address already exists.")

    user = User(
        full_name=data["full_name"],
        email=data["email"],
        password_hash=hash_password(data["password"]),
        # Self-registration always assigns least-privileged REQUESTER role
        role=UserRole.REQUESTER,
        department=data["department"],
        job_title=data["job_title"],
        is_active=True,
    )
    db.session.add(user)
    db.session.commit()
    return user


def authenticate_user(email: str, password: str) -> User:
    user = db.session.query(User).filter(User.email == email).first()
    if not user or not verify_password(password, user.password_hash):
        raise UnauthorizedError("Invalid email or password.")
    if not user.is_active:
        raise ForbiddenError("This account has been deactivated.")
    return user


def create_session(user: User) -> tuple[AuthSession, str]:
    raw_token = generate_opaque_token()
    csrf_token = generate_csrf_token()
    lifetime = current_app.config["SESSION_LIFETIME"]
    expires_at = datetime.now(timezone.utc) + lifetime

    session = AuthSession(
        user_id=user.id,
        token_hash=hash_session_token(raw_token),
        csrf_token=csrf_token,
        expires_at=expires_at,
    )
    db.session.add(session)
    db.session.commit()
    return session, raw_token


def revoke_session(session: AuthSession | None) -> None:
    if session is None:
        return
    session.revoked_at = datetime.now(timezone.utc)
    db.session.commit()


def update_user_profile(user: User, updates: dict[str, str]) -> User:
    for field in ("full_name", "department", "job_title"):
        if field in updates:
            setattr(user, field, updates[field])
    db.session.commit()
    return user
