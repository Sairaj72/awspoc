from flask import Blueprint, g, request

from app.middleware.auth import require_auth
from app.schemas.validators import (
    validate_create_ticket_payload,
    validate_status_update_payload,
    validate_ticket_query_params,
    validate_update_ticket_payload,
)
from app.services.ticket_service import (
    create_ticket,
    delete_ticket,
    get_ticket_details,
    list_tickets,
    update_ticket,
    update_ticket_status,
)
from app.utils.responses import ok

tickets_bp = Blueprint("tickets", __name__, url_prefix="/api/v1/tickets")


@tickets_bp.post("")
@require_auth
def create_ticket_route():
    data = validate_create_ticket_payload(request.get_json(silent=True))
    ticket = create_ticket(g.current_user, data)
    return ok(
        data={"ticket": ticket.to_dict(include_relations=True)},
        message="Ticket created successfully",
        status=201,
    )


@tickets_bp.get("")
@require_auth
def list_tickets_route():
    params = validate_ticket_query_params(request.args)
    result = list_tickets(g.current_user, params)
    return ok(data=result, message="Tickets retrieved successfully")


@tickets_bp.get("/<ticket_id>")
@require_auth
def get_ticket_route(ticket_id: str):
    ticket_data = get_ticket_details(g.current_user, ticket_id)
    return ok(data={"ticket": ticket_data}, message="Ticket retrieved successfully")


@tickets_bp.put("/<ticket_id>")
@require_auth
def update_ticket_route(ticket_id: str):
    updates = validate_update_ticket_payload(request.get_json(silent=True))
    ticket = update_ticket(g.current_user, ticket_id, updates)
    return ok(
        data={"ticket": ticket.to_dict(include_relations=True)},
        message="Ticket updated successfully",
    )


@tickets_bp.patch("/<ticket_id>/status")
@require_auth
def update_ticket_status_route(ticket_id: str):
    new_status = validate_status_update_payload(request.get_json(silent=True))
    ticket = update_ticket_status(g.current_user, ticket_id, new_status)
    return ok(
        data={"ticket": ticket.to_dict(include_relations=True)},
        message="Ticket status updated successfully",
    )


@tickets_bp.delete("/<ticket_id>")
@require_auth
def delete_ticket_route(ticket_id: str):
    delete_ticket(g.current_user, ticket_id)
    return ok(data={}, message="Ticket deleted successfully")
