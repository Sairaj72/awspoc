import logging
import time
import uuid

from flask import Flask, g, request

logger = logging.getLogger("ticketdesk.http")


def register_request_context(app: Flask) -> None:
    @app.before_request
    def start_request_context() -> None:
        incoming_id = request.headers.get("X-Request-ID", "").strip()
        g.request_id = incoming_id[:64] if incoming_id else str(uuid.uuid4())
        g.request_started_at = time.monotonic()

    @app.after_request
    def finish_request_context(response):
        request_id = getattr(g, "request_id", None)
        if request_id:
            response.headers["X-Request-ID"] = request_id

        # Baseline security headers on all API responses
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("Cache-Control", "no-store")

        started = getattr(g, "request_started_at", None)
        duration_ms = round((time.monotonic() - started) * 1000, 2) if started else 0.0

        # Log without query strings containing sensitive tokens or request bodies
        logger.info(
            "http_request",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.path,
                "status_code": response.status_code,
                "duration_ms": duration_ms,
                "user_id": getattr(getattr(g, "current_user", None), "id", None),
            },
        )
        return response
