from flask import Blueprint, g, request

from app.middleware.auth import require_auth
from app.schemas.validators import validate_comment_payload
from app.services.ticket_service import create_comment, create_reply, list_ticket_comments
from app.utils.responses import ok

comments_bp = Blueprint("comments", __name__, url_prefix="/api/v1")


@comments_bp.get("/tickets/<ticket_id>/comments")
@require_auth
def list_comments_route(ticket_id: str):
    comments = list_ticket_comments(g.current_user, ticket_id)
    return ok(data={"comments": comments}, message="Comments retrieved successfully")


@comments_bp.post("/tickets/<ticket_id>/comments")
@require_auth
def create_comment_route(ticket_id: str):
    content = validate_comment_payload(request.get_json(silent=True))
    comment = create_comment(g.current_user, ticket_id, content)
    return ok(
        data={"comment": comment.to_dict(include_replies=True)},
        message="Comment added successfully",
        status=201,
    )


@comments_bp.post("/comments/<comment_id>/replies")
@require_auth
def create_reply_route(comment_id: str):
    content = validate_comment_payload(request.get_json(silent=True))
    reply = create_reply(g.current_user, comment_id, content)
    return ok(
        data={"reply": reply.to_dict(include_replies=False)},
        message="Reply added successfully",
        status=201,
    )
