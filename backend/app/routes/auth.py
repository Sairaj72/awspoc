from flask import Blueprint, current_app, g, request

from app.errors.exceptions import UnauthorizedError
from app.middleware.auth import require_auth
from app.schemas.validators import validate_login_payload, validate_register_payload
from app.security.rate_limit import enforce_auth_rate_limit
from app.services.auth_service import (
    authenticate_user,
    create_session,
    register_user,
    revoke_session,
)
from app.utils.responses import ok

auth_bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")


def _attach_session_cookies(response, raw_token: str, csrf_token: str) -> None:
    max_age = int(current_app.config["SESSION_LIFETIME"].total_seconds())
    secure = bool(current_app.config.get("SESSION_COOKIE_SECURE", True))
    samesite = str(current_app.config.get("SESSION_COOKIE_SAMESITE", "Lax"))
    session_cookie_name = str(current_app.config.get("SESSION_COOKIE_NAME", "ticketdesk_session"))
    csrf_cookie_name = str(current_app.config.get("CSRF_COOKIE_NAME", "csrf_token"))

    response.set_cookie(
        session_cookie_name,
        raw_token,
        max_age=max_age,
        httponly=bool(current_app.config.get("SESSION_COOKIE_HTTPONLY", True)),
        secure=secure,
        samesite=samesite,
        path="/",
    )
    response.set_cookie(
        csrf_cookie_name,
        csrf_token,
        max_age=max_age,
        httponly=False,
        secure=secure,
        samesite=samesite,
        path="/",
    )


def _clear_session_cookies(response) -> None:
    session_cookie_name = str(current_app.config.get("SESSION_COOKIE_NAME", "ticketdesk_session"))
    csrf_cookie_name = str(current_app.config.get("CSRF_COOKIE_NAME", "csrf_token"))
    response.delete_cookie(session_cookie_name, path="/")
    response.delete_cookie(csrf_cookie_name, path="/")


@auth_bp.post("/register")
def register():
    enforce_auth_rate_limit("register")
    payload = validate_register_payload(request.get_json(silent=True))
    user = register_user(payload)
    session, raw_token = create_session(user)

    response, status = ok(
        data={"user": user.to_public_dict(), "csrf_token": session.csrf_token},
        message="Account created successfully",
        status=201,
    )
    _attach_session_cookies(response, raw_token, session.csrf_token)
    return response, status


@auth_bp.post("/login")
def login():
    enforce_auth_rate_limit("login")
    payload = validate_login_payload(request.get_json(silent=True))
    user = authenticate_user(payload["email"], payload["password"])
    session, raw_token = create_session(user)

    response, status = ok(
        data={"user": user.to_public_dict(), "csrf_token": session.csrf_token},
        message="Signed in successfully",
        status=200,
    )
    _attach_session_cookies(response, raw_token, session.csrf_token)
    return response, status


@auth_bp.post("/logout")
@require_auth
def logout():
    revoke_session(getattr(g, "current_session", None))
    response, status = ok(data={}, message="Signed out successfully", status=200)
    _clear_session_cookies(response)
    return response, status


@auth_bp.get("/me")
@require_auth
def me():
    user = getattr(g, "current_user", None)
    session = getattr(g, "current_session", None)
    if user is None or session is None:
        raise UnauthorizedError("Authentication required")
    return ok(
        data={"user": user.to_public_dict(), "csrf_token": session.csrf_token},
        message="Session retrieved successfully",
    )
