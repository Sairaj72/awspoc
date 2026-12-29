import hashlib
import hmac
import secrets


def generate_opaque_token(num_bytes: int = 32) -> str:
    """Generate a cryptographically secure URL-safe opaque session token."""
    return secrets.token_urlsafe(num_bytes)


def hash_session_token(raw_token: str) -> str:
    """Return SHA-256 hex digest so raw session tokens are never stored in the database."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_csrf_token(num_bytes: int = 24) -> str:
    """Generate a cryptographically secure CSRF synchronizer token."""
    return secrets.token_urlsafe(num_bytes)


def constant_time_equals(expected: str | None, provided: str | None) -> bool:
    """Compare two secrets in constant time to prevent timing side-channels."""
    if not expected or not provided:
        return False
    return hmac.compare_digest(expected.encode("utf-8"), provided.encode("utf-8"))
