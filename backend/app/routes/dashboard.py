from flask import Blueprint, g, request

from app.middleware.auth import require_auth
from app.services.dashboard_service import (
    get_counts_by_category,
    get_counts_by_priority,
    get_counts_by_status,
    get_dashboard_summary,
    get_recent_tickets,
)
from app.utils.responses import ok

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/v1/dashboard")


@dashboard_bp.get("/summary")
@require_auth
def summary_route():
    return ok(
        data={"summary": get_dashboard_summary(g.current_user)},
        message="Dashboard summary retrieved successfully",
    )


@dashboard_bp.get("/by-status")
@require_auth
def by_status_route():
    return ok(
        data={"items": get_counts_by_status(g.current_user)},
        message="Status breakdown retrieved successfully",
    )


@dashboard_bp.get("/by-priority")
@require_auth
def by_priority_route():
    return ok(
        data={"items": get_counts_by_priority(g.current_user)},
        message="Priority breakdown retrieved successfully",
    )


@dashboard_bp.get("/by-category")
@require_auth
def by_category_route():
    return ok(
        data={"items": get_counts_by_category(g.current_user)},
        message="Category breakdown retrieved successfully",
    )


@dashboard_bp.get("/recent")
@require_auth
def recent_route():
    raw_limit = request.args.get("limit", "8")
    try:
        limit = int(raw_limit)
    except ValueError:
        limit = 8
    return ok(
        data={"items": get_recent_tickets(g.current_user, limit=limit)},
        message="Recent tickets retrieved successfully",
    )
