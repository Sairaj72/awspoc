from functools import wraps
from typing import Callable, TypeVar

from flask import Flask, current_app, g, request

from app.errors.exceptions import ForbiddenError, UnauthorizedError
from app.extensions import db
from app.models.auth_session import AuthSession
from app.models.user import User, UserRole
from app.security.tokens import constant_time_equals, hash_session_token

F = TypeVar("F", bound=Callable)
MUTATING_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})


def _extract_raw_token() -> str | None:
    cookie_name = current_app.config.get("SESSION_COOKIE_NAME", "ticketdesk_session")
    token = request.cookies.get(cookie_name)
    if token:
        return token.strip()
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        candidate = auth_header[7:].strip()
        return candidate or None
    return None


def _is_cookie_authenticated() -> bool:
    cookie_name = current_app.config.get("SESSION_COOKIE_NAME", "ticketdesk_session")
    return bool(request.cookies.get(cookie_name))


def register_auth_loader(app: Flask) -> None:
    @app.before_request
    def load_current_session() -> None:
        g.current_user = None
        g.current_session = None

        raw_token = _extract_raw_token()
        if not raw_token:
            return

        token_hash = hash_session_token(raw_token)
        session = (
            db.session.query(AuthSession)
            .filter(AuthSession.token_hash == token_hash)
            .first()
        )
        if not session or not session.is_valid():
            return

        user = db.session.get(User, session.user_id)
        if not user or not user.is_active:
            return

        g.current_session = session
        g.current_user = user


def verify_csrf_if_needed() -> None:
    if not current_app.config.get("CSRF_ENABLED", True):
        return
    if request.method not in MUTATING_METHODS:
        return
    if not _is_cookie_authenticated():
        return

    session: AuthSession | None = getattr(g, "current_session", None)
    provided_csrf = request.headers.get("X-CSRF-Token", "").strip()
    csrf_cookie_name = current_app.config.get("CSRF_COOKIE_NAME", "csrf_token")
    cookie_csrf = request.cookies.get(csrf_cookie_name, "").strip()

    if not session:
        raise UnauthorizedError("Authentication required")

    if not constant_time_equals(session.csrf_token, provided_csrf) or (
        cookie_csrf and not constant_time_equals(cookie_csrf, provided_csrf)
    ):
        raise ForbiddenError("Invalid or missing CSRF token")


def require_auth(fn: F) -> F:
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if getattr(g, "current_user", None) is None or getattr(g, "current_session", None) is None:
            raise UnauthorizedError("Authentication required")
        verify_csrf_if_needed()
        return fn(*args, **kwargs)

    return wrapper  # type: ignore[return-value]


def require_roles(*allowed_roles: UserRole) -> Callable[[F], F]:
    allowed = frozenset(allowed_roles)

    def decorator(fn: F) -> F:
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user: User | None = getattr(g, "current_user", None)
            if user is None or getattr(g, "current_session", None) is None:
                raise UnauthorizedError("Authentication required")
            verify_csrf_if_needed()
            if user.role not in allowed:
                raise ForbiddenError("Insufficient permissions for this resource")
            return fn(*args, **kwargs)

        return wrapper  # type: ignore[return-value]

    return decorator
