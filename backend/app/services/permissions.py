from app.errors.exceptions import ConflictError, ForbiddenError
from app.models.ticket import Ticket, TicketStatus
from app.models.user import User, UserRole

ALLOWED_STATUS_TRANSITIONS: dict[TicketStatus, frozenset[TicketStatus]] = {
    TicketStatus.OPEN: frozenset({TicketStatus.IN_PROGRESS}),
    TicketStatus.IN_PROGRESS: frozenset({TicketStatus.RESOLVED}),
    TicketStatus.RESOLVED: frozenset({TicketStatus.CLOSED}),
    TicketStatus.CLOSED: frozenset(),
}


def can_view_ticket(user: User, ticket: Ticket) -> bool:
    if user.role in {UserRole.ADMIN, UserRole.SUPPORT_AGENT}:
        return True
    return ticket.created_by == user.id


def assert_can_view_ticket(user: User, ticket: Ticket) -> None:
    if not can_view_ticket(user, ticket):
        raise ForbiddenError("You do not have permission to access this ticket")


def can_edit_ticket_metadata(user: User, ticket: Ticket) -> bool:
    if user.role == UserRole.ADMIN:
        return True
    if user.role == UserRole.SUPPORT_AGENT:
        return True
    return ticket.created_by == user.id and ticket.status == TicketStatus.OPEN


def assert_can_edit_ticket(user: User, ticket: Ticket) -> None:
    if not can_edit_ticket_metadata(user, ticket):
        raise ForbiddenError("You do not have permission to modify this ticket")


def can_assign_ticket(user: User) -> bool:
    return user.role in {UserRole.ADMIN, UserRole.SUPPORT_AGENT}


def assert_can_update_status(user: User, ticket: Ticket) -> None:
    if user.role not in {UserRole.ADMIN, UserRole.SUPPORT_AGENT}:
        raise ForbiddenError("Only Support Agents or Admins can update ticket status")


def assert_valid_status_transition(current: TicketStatus, target: TicketStatus) -> None:
    if current == target:
        raise ConflictError(f"Ticket is already in status {current.value}.")
    allowed = ALLOWED_STATUS_TRANSITIONS.get(current, frozenset())
    if target not in allowed:
        expected = ", ".join(item.value for item in allowed) or "none (terminal state)"
        raise ConflictError(
            f"Invalid status transition from {current.value} to {target.value}. Allowed next status: {expected}."
        )


def assert_can_delete_ticket(user: User, ticket: Ticket) -> None:
    if user.role != UserRole.ADMIN:
        raise ForbiddenError("Only Admins can delete tickets")


def assert_can_delete_attachment(user: User, ticket: Ticket, uploaded_by: str) -> None:
    if user.role == UserRole.ADMIN:
        return
    if user.role == UserRole.SUPPORT_AGENT:
        return
    if ticket.created_by == user.id and uploaded_by == user.id and ticket.status == TicketStatus.OPEN:
        return
    raise ForbiddenError("You do not have permission to delete this attachment")
