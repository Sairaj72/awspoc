from datetime import datetime, timezone
import re
from typing import Any

from sqlalchemy import asc, case, desc, or_

from app.errors.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.extensions import db
from app.models.attachment import Attachment, AttachmentStatus
from app.models.comment import Comment
from app.models.ticket import Ticket, TicketPriority, TicketStatus
from app.models.ticket_history import TicketStatusHistory
from app.models.user import User, UserRole
from app.services.permissions import (
    assert_can_delete_attachment,
    assert_can_delete_ticket,
    assert_can_edit_ticket,
    assert_can_update_status,
    assert_can_view_ticket,
    assert_valid_status_transition,
    can_assign_ticket,
)
from app.services.storage_service import build_object_key, get_storage_service

TICKET_NUMBER_RE = re.compile(r"^TKT-(\d+)$")


def _next_ticket_number() -> str:
    rows = db.session.query(Ticket.ticket_number).all()
    max_num = 1000
    for (num_str,) in rows:
        match = TICKET_NUMBER_RE.match(num_str or "")
        if match:
            max_num = max(max_num, int(match.group(1)))
    return f"TKT-{max_num + 1}"


def get_ticket_or_404(ticket_id: str) -> Ticket:
    ticket = db.session.get(Ticket, ticket_id)
    if not ticket:
        raise NotFoundError("Ticket not found.")
    return ticket


def create_ticket(user: User, data: dict[str, Any]) -> Ticket:
    ticket = Ticket(
        ticket_number=_next_ticket_number(),
        title=data["title"],
        description=data["description"],
        category=data["category"],
        priority=data["priority"],
        status=TicketStatus.OPEN,
        created_by=user.id,
        assigned_to=None,
    )
    db.session.add(ticket)
    db.session.flush()

    history = TicketStatusHistory(
        ticket_id=ticket.id,
        changed_by=user.id,
        previous_status=None,
        new_status=TicketStatus.OPEN,
    )
    db.session.add(history)
    db.session.commit()
    db.session.refresh(ticket)
    return ticket


def list_tickets(user: User, params: dict[str, Any]) -> dict[str, Any]:
    query = db.session.query(Ticket)

    # Role-based visibility scoping
    if user.role == UserRole.REQUESTER:
        query = query.filter(Ticket.created_by == user.id)
    elif params["scope"] == "mine":
        query = query.filter(Ticket.created_by == user.id)
    elif params["scope"] == "assigned":
        query = query.filter(Ticket.assigned_to == user.id)

    if params["status"] is not None:
        query = query.filter(Ticket.status == params["status"])
    if params["priority"] is not None:
        query = query.filter(Ticket.priority == params["priority"])
    if params["category"] is not None:
        query = query.filter(Ticket.category == params["category"])
    if params["assigned_to"] is not None and user.role != UserRole.REQUESTER:
        if params["assigned_to"] == "unassigned":
            query = query.filter(Ticket.assigned_to.is_(None))
        else:
            query = query.filter(Ticket.assigned_to == params["assigned_to"])

    search = params["search"]
    if search:
        escaped = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        pattern = f"%{escaped}%"
        query = query.filter(
            or_(
                Ticket.title.ilike(pattern, escape="\\"),
                Ticket.description.ilike(pattern, escape="\\"),
                Ticket.ticket_number.ilike(pattern, escape="\\"),
            )
        )

    total = query.count()

    sort_by = params["sort_by"]
    sort_order = params["sort_order"]
    if sort_by == "priority":
        priority_rank = case(
            (Ticket.priority == TicketPriority.CRITICAL, 4),
            (Ticket.priority == TicketPriority.HIGH, 3),
            (Ticket.priority == TicketPriority.MEDIUM, 2),
            else_=1,
        )
        sort_col = priority_rank
    elif sort_by == "status":
        status_rank = case(
            (Ticket.status == TicketStatus.OPEN, 1),
            (Ticket.status == TicketStatus.IN_PROGRESS, 2),
            (Ticket.status == TicketStatus.RESOLVED, 3),
            else_=4,
        )
        sort_col = status_rank
    else:
        sort_col = getattr(Ticket, sort_by)

    order_expr = asc(sort_col) if sort_order == "asc" else desc(sort_col)
    page = params["page"]
    page_size = params["page_size"]
    items = (
        query.order_by(order_expr, desc(Ticket.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    total_pages = max(1, (total + page_size - 1) // page_size)
    return {
        "items": [item.to_dict(include_relations=False) for item in items],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": total_pages,
        },
    }


def get_ticket_details(user: User, ticket_id: str) -> dict[str, object]:
    ticket = get_ticket_or_404(ticket_id)
    assert_can_view_ticket(user, ticket)
    return ticket.to_dict(include_relations=True)


def update_ticket(user: User, ticket_id: str, updates: dict[str, Any]) -> Ticket:
    ticket = get_ticket_or_404(ticket_id)
    assert_can_edit_ticket(user, ticket)

    if "assigned_to" in updates:
        if not can_assign_ticket(user):
            raise ForbiddenError("Only Support Agents or Admins can assign tickets")
        assignee_id = updates["assigned_to"]
        if assignee_id is not None:
            assignee = db.session.get(User, assignee_id)
            if not assignee or not assignee.is_active:
                raise ValidationError({"assigned_to": ["Selected assignee does not exist or is inactive."]})
            if assignee.role not in {UserRole.ADMIN, UserRole.SUPPORT_AGENT}:
                raise ValidationError({"assigned_to": ["Tickets can only be assigned to Support Agents or Admins."]})
        ticket.assigned_to = assignee_id

    for field in ("title", "description", "category", "priority"):
        if field in updates:
            setattr(ticket, field, updates[field])

    db.session.commit()
    db.session.refresh(ticket)
    return ticket


def update_ticket_status(user: User, ticket_id: str, new_status: TicketStatus) -> Ticket:
    ticket = get_ticket_or_404(ticket_id)
    assert_can_update_status(user, ticket)
    assert_valid_status_transition(ticket.status, new_status)

    previous_status = ticket.status
    ticket.status = new_status
    if new_status == TicketStatus.RESOLVED:
        ticket.resolved_at = datetime.now(timezone.utc)

    history = TicketStatusHistory(
        ticket_id=ticket.id,
        changed_by=user.id,
        previous_status=previous_status,
        new_status=new_status,
    )
    db.session.add(history)
    db.session.commit()
    db.session.refresh(ticket)
    return ticket


def delete_ticket(user: User, ticket_id: str) -> None:
    ticket = get_ticket_or_404(ticket_id)
    assert_can_delete_ticket(user, ticket)
    db.session.delete(ticket)
    db.session.commit()


def list_ticket_comments(user: User, ticket_id: str) -> list[dict[str, object]]:
    ticket = get_ticket_or_404(ticket_id)
    assert_can_view_ticket(user, ticket)
    top_level = [c for c in ticket.comments if c.parent_comment_id is None]
    return [c.to_dict(include_replies=True) for c in top_level]


def create_comment(user: User, ticket_id: str, content: str) -> Comment:
    ticket = get_ticket_or_404(ticket_id)
    assert_can_view_ticket(user, ticket)

    comment = Comment(
        ticket_id=ticket.id,
        user_id=user.id,
        parent_comment_id=None,
        content=content,
    )
    db.session.add(comment)
    db.session.commit()
    db.session.refresh(comment)
    return comment


def create_reply(user: User, parent_comment_id: str, content: str) -> Comment:
    parent = db.session.get(Comment, parent_comment_id)
    if not parent:
        raise NotFoundError("Parent comment not found.")
    ticket = get_ticket_or_404(parent.ticket_id)
    assert_can_view_ticket(user, ticket)

    if parent.parent_comment_id is not None:
        raise ConflictError("Replies can only be added to top-level comments.")

    reply = Comment(
        ticket_id=ticket.id,
        user_id=user.id,
        parent_comment_id=parent.id,
        content=content,
    )
    db.session.add(reply)
    db.session.commit()
    db.session.refresh(reply)
    return reply


def create_attachment_presign(
    user: User,
    ticket_id: str,
    original_filename: str,
    content_type: str,
    file_size: int,
    expires_in: int,
) -> dict[str, object]:
    ticket = get_ticket_or_404(ticket_id)
    assert_can_view_ticket(user, ticket)

    object_key = build_object_key(ticket.id, original_filename)
    storage = get_storage_service()
    upload_info = storage.generate_presigned_upload(object_key, content_type, expires_in)

    attachment = Attachment(
        ticket_id=ticket.id,
        uploaded_by=user.id,
        original_filename=original_filename,
        object_key=object_key,
        content_type=content_type,
        file_size=file_size,
        processing_status=AttachmentStatus.PENDING,
    )
    db.session.add(attachment)
    db.session.commit()
    db.session.refresh(attachment)

    return {
        "attachment": attachment.to_dict(),
        "upload": upload_info,
    }


def complete_attachment_upload(user: User, ticket_id: str, attachment_id: str) -> Attachment:
    ticket = get_ticket_or_404(ticket_id)
    assert_can_view_ticket(user, ticket)

    attachment = db.session.get(Attachment, attachment_id)
    if not attachment or attachment.ticket_id != ticket.id:
        raise NotFoundError("Attachment not found for this ticket.")
    if attachment.uploaded_by != user.id and user.role == UserRole.REQUESTER:
        raise ForbiddenError("You can only finalize your own attachments.")

    storage = get_storage_service()
    verification = storage.verify_uploaded_object(attachment.object_key)
    if not verification.get("exists"):
        attachment.processing_status = AttachmentStatus.FAILED
        db.session.commit()
        raise ConflictError("Uploaded file could not be verified in storage.")

    attachment.processing_status = (
        AttachmentStatus.THUMBNAIL_PENDING
        if attachment.content_type.startswith("image/")
        else AttachmentStatus.READY
    )
    db.session.commit()
    db.session.refresh(attachment)
    return attachment


def list_ticket_attachments(user: User, ticket_id: str) -> list[dict[str, object]]:
    ticket = get_ticket_or_404(ticket_id)
    assert_can_view_ticket(user, ticket)
    return [item.to_dict() for item in ticket.attachments]


def get_attachment_download_url(
    user: User, attachment_id: str, expires_in: int
) -> dict[str, object]:
    attachment = db.session.get(Attachment, attachment_id)
    if not attachment:
        raise NotFoundError("Attachment not found.")
    ticket = get_ticket_or_404(attachment.ticket_id)
    assert_can_view_ticket(user, ticket)

    storage = get_storage_service()
    download_url = storage.generate_presigned_download(
        attachment.object_key, attachment.original_filename, expires_in
    )
    return {
        "attachment_id": attachment.id,
        "filename": attachment.original_filename,
        "content_type": attachment.content_type,
        "download_url": download_url,
        "expires_in": expires_in,
    }


def delete_attachment(user: User, attachment_id: str) -> None:
    attachment = db.session.get(Attachment, attachment_id)
    if not attachment:
        raise NotFoundError("Attachment not found.")
    ticket = get_ticket_or_404(attachment.ticket_id)
    assert_can_delete_attachment(user, ticket, attachment.uploaded_by)

    storage = get_storage_service()
    storage.delete_object(attachment.object_key)
    db.session.delete(attachment)
    db.session.commit()
