from flask import Blueprint, current_app, g, request

from app.errors.exceptions import ValidationError
from app.middleware.auth import require_auth
from app.schemas.validators import validate_attachment_presign_payload
from app.services.ticket_service import (
    complete_attachment_upload,
    create_attachment_presign,
    delete_attachment,
    get_attachment_download_url,
    list_ticket_attachments,
)
from app.utils.responses import ok

attachments_bp = Blueprint("attachments", __name__, url_prefix="/api/v1")


@attachments_bp.post("/tickets/<ticket_id>/attachments/presign")
@require_auth
def presign_attachment_route(ticket_id: str):
    allowed_types = current_app.config["ALLOWED_ATTACHMENT_CONTENT_TYPES"]
    max_bytes = int(current_app.config["MAX_ATTACHMENT_BYTES"])
    expires_in = int(current_app.config["PRESIGN_EXPIRY_SECONDS"])

    payload = validate_attachment_presign_payload(
        request.get_json(silent=True),
        allowed_content_types=allowed_types,
        max_bytes=max_bytes,
    )
    result = create_attachment_presign(
        g.current_user,
        ticket_id=ticket_id,
        original_filename=payload["original_filename"],
        content_type=payload["content_type"],
        file_size=payload["file_size"],
        expires_in=expires_in,
    )
    return ok(data=result, message="Upload URL generated successfully", status=201)


@attachments_bp.post("/tickets/<ticket_id>/attachments/complete")
@require_auth
def complete_attachment_route(ticket_id: str):
    body = request.get_json(silent=True) or {}
    attachment_id = body.get("attachment_id") if isinstance(body, dict) else None
    if not isinstance(attachment_id, str) or not attachment_id.strip():
        raise ValidationError({"attachment_id": ["attachment_id is required."]})

    attachment = complete_attachment_upload(g.current_user, ticket_id, attachment_id.strip())
    return ok(
        data={"attachment": attachment.to_dict()},
        message="Attachment upload finalized successfully",
    )


@attachments_bp.get("/tickets/<ticket_id>/attachments")
@require_auth
def list_attachments_route(ticket_id: str):
    attachments = list_ticket_attachments(g.current_user, ticket_id)
    return ok(data={"attachments": attachments}, message="Attachments retrieved successfully")


@attachments_bp.get("/attachments/<attachment_id>/download")
@require_auth
def download_attachment_route(attachment_id: str):
    expires_in = int(current_app.config["PRESIGN_EXPIRY_SECONDS"])
    result = get_attachment_download_url(g.current_user, attachment_id, expires_in)
    return ok(data=result, message="Download URL generated successfully")


@attachments_bp.delete("/attachments/<attachment_id>")
@require_auth
def delete_attachment_route(attachment_id: str):
    delete_attachment(g.current_user, attachment_id)
    return ok(data={}, message="Attachment deleted successfully")
