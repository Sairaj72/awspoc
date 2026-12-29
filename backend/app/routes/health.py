from flask import Blueprint
from sqlalchemy import text

from app.extensions import db
from app.utils.responses import fail, ok

health_bp = Blueprint("health", __name__)


@health_bp.get("/health")
@health_bp.get("/api/v1/health")
def liveness():
    return ok(data={"status": "healthy"}, message="Service is running")


@health_bp.get("/ready")
@health_bp.get("/api/v1/ready")
def readiness():
    try:
        db.session.execute(text("SELECT 1"))
        return ok(data={"status": "ready", "database": "connected"}, message="Service is ready")
    except Exception:
        return fail("Database connectivity check failed", status=503)
