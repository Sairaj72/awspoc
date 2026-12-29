import pytest

from app.errors.exceptions import ConflictError, ValidationError
from app.models.ticket import TicketStatus
from app.schemas.validators import (
    sanitize_filename,
    validate_attachment_presign_payload,
    validate_create_ticket_payload,
    validate_register_payload,
)
from app.services.permissions import assert_valid_status_transition


def test_status_transitions_are_sequential():
    assert_valid_status_transition(TicketStatus.OPEN, TicketStatus.IN_PROGRESS)
    assert_valid_status_transition(TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED)
    assert_valid_status_transition(TicketStatus.RESOLVED, TicketStatus.CLOSED)

    with pytest.raises(ConflictError):
        assert_valid_status_transition(TicketStatus.OPEN, TicketStatus.RESOLVED)

    with pytest.raises(ConflictError):
        assert_valid_status_transition(TicketStatus.CLOSED, TicketStatus.OPEN)

    with pytest.raises(ConflictError):
        assert_valid_status_transition(TicketStatus.OPEN, TicketStatus.OPEN)


def test_sanitize_filename_removes_traversal_and_special_chars():
    assert sanitize_filename("../../etc/passwd") == "passwd"
    assert sanitize_filename("error log (final)!.png") == "error_log_final_.png"
    assert sanitize_filename("   ") == "attachment"


def test_validate_register_payload_enforces_password_strength():
    with pytest.raises(ValidationError) as exc:
        validate_register_payload(
            {"full_name": "Alice", "email": "alice@example.com", "password": "onlyletters"}
        )
    assert "password" in exc.value.errors


def test_validate_create_ticket_payload_normalizes_enums():
    result = validate_create_ticket_payload(
        {
            "title": "Laptop battery draining rapidly",
            "description": "Battery drops from 100% to 20% within 45 minutes.",
            "category": "hardware",
            "priority": "high",
        }
    )
    assert result["category"].value == "HARDWARE"
    assert result["priority"].value == "HIGH"


def test_validate_attachment_presign_rejects_disallowed_type_and_oversize():
    allowed = frozenset({"image/png", "application/pdf"})
    with pytest.raises(ValidationError) as exc:
        validate_attachment_presign_payload(
            {"filename": "run.exe", "content_type": "application/x-msdownload", "file_size": 2048},
            allowed_content_types=allowed,
            max_bytes=1024,
        )
    assert "content_type" in exc.value.errors
    assert "file_size" in exc.value.errors
