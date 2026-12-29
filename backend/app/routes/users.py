from flask import Blueprint, g, request

from app.extensions import db
from app.middleware.auth import require_auth, require_roles
from app.models.user import User, UserRole
from app.schemas.validators import validate_profile_update_payload
from app.services.auth_service import update_user_profile
from app.utils.responses import ok

users_bp = Blueprint("users", __name__, url_prefix="/api/v1/users")


@users_bp.get("")
@require_roles(UserRole.ADMIN)
def list_users_route():
    users = db.session.query(User).order_by(User.full_name.asc()).all()
    return ok(
        data={"users": [user.to_public_dict() for user in users]},
        message="Users retrieved successfully",
    )


@users_bp.get("/agents")
@require_roles(UserRole.ADMIN, UserRole.SUPPORT_AGENT)
def list_agents_route():
    agents = (
        db.session.query(User)
        .filter(User.role.in_([UserRole.ADMIN, UserRole.SUPPORT_AGENT]), User.is_active.is_(True))
        .order_by(User.full_name.asc())
        .all()
    )
    return ok(
        data={"agents": [agent.to_public_dict() for agent in agents]},
        message="Support agents retrieved successfully",
    )


@users_bp.put("/me")
@require_auth
def update_me_route():
    updates = validate_profile_update_payload(request.get_json(silent=True))
    user = update_user_profile(g.current_user, updates)
    return ok(data={"user": user.to_public_dict()}, message="Profile updated successfully")
