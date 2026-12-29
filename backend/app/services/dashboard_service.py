from sqlalchemy import desc, func

from app.extensions import db
from app.models.ticket import Ticket, TicketCategory, TicketPriority, TicketStatus
from app.models.user import User, UserRole


def _scoped_ticket_query(user: User):
    query = db.session.query(Ticket)
    if user.role == UserRole.REQUESTER:
        query = query.filter(Ticket.created_by == user.id)
    return query


def get_dashboard_summary(user: User) -> dict[str, int]:
    base = _scoped_ticket_query(user)
    total = base.count()
    open_count = base.filter(Ticket.status == TicketStatus.OPEN).count()
    in_progress = base.filter(Ticket.status == TicketStatus.IN_PROGRESS).count()
    resolved = base.filter(Ticket.status == TicketStatus.RESOLVED).count()
    closed = base.filter(Ticket.status == TicketStatus.CLOSED).count()
    critical = base.filter(Ticket.priority == TicketPriority.CRITICAL).count()
    unassigned = base.filter(Ticket.assigned_to.is_(None)).count()
    return {
        "total": total,
        "open": open_count,
        "in_progress": in_progress,
        "resolved": resolved,
        "closed": closed,
        "critical": critical,
        "unassigned": unassigned,
    }


def get_counts_by_status(user: User) -> list[dict[str, object]]:
    query = db.session.query(Ticket.status, func.count(Ticket.id))
    if user.role == UserRole.REQUESTER:
        query = query.filter(Ticket.created_by == user.id)
    rows = query.group_by(Ticket.status).all()
    counts = {status: count for status, count in rows}
    return [
        {"key": status.value, "count": int(counts.get(status, 0))}
        for status in TicketStatus
    ]


def get_counts_by_priority(user: User) -> list[dict[str, object]]:
    query = db.session.query(Ticket.priority, func.count(Ticket.id))
    if user.role == UserRole.REQUESTER:
        query = query.filter(Ticket.created_by == user.id)
    rows = query.group_by(Ticket.priority).all()
    counts = {priority: count for priority, count in rows}
    return [
        {"key": priority.value, "count": int(counts.get(priority, 0))}
        for priority in TicketPriority
    ]


def get_counts_by_category(user: User) -> list[dict[str, object]]:
    query = db.session.query(Ticket.category, func.count(Ticket.id))
    if user.role == UserRole.REQUESTER:
        query = query.filter(Ticket.created_by == user.id)
    rows = query.group_by(Ticket.category).all()
    counts = {category: count for category, count in rows}
    return [
        {"key": category.value, "count": int(counts.get(category, 0))}
        for category in TicketCategory
        if counts.get(category, 0) > 0
    ]


def get_recent_tickets(user: User, limit: int = 8) -> list[dict[str, object]]:
    safe_limit = max(1, min(limit, 25))
    items = (
        _scoped_ticket_query(user)
        .order_by(desc(Ticket.created_at))
        .limit(safe_limit)
        .all()
    )
    return [item.to_dict(include_relations=False) for item in items]
