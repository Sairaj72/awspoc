"""Development-only idempotent seed script for TicketDesk.

Refuses to run when FLASK_ENV=production. Passwords are supplied via environment
variables (or generated transiently if omitted) so no fixed credentials are baked
into production code.
"""

from datetime import datetime, timezone
import os
import secrets
import sys

from app import create_app
from app.extensions import db
from app.models.comment import Comment
from app.models.ticket import Ticket, TicketCategory, TicketPriority, TicketStatus
from app.models.ticket_history import TicketStatusHistory
from app.models.user import User, UserRole
from app.security.passwords import hash_password


def _get_or_create_user(
    email: str,
    full_name: str,
    role: UserRole,
    department: str,
    job_title: str,
    env_password_key: str,
) -> tuple[User, bool]:
    existing = db.session.query(User).filter(User.email == email).first()
    if existing:
        return existing, False

    password = os.environ.get(env_password_key) or secrets.token_urlsafe(16)
    user = User(
        email=email,
        full_name=full_name,
        password_hash=hash_password(password),
        role=role,
        department=department,
        job_title=job_title,
        is_active=True,
    )
    db.session.add(user)
    db.session.flush()
    if not os.environ.get(env_password_key):
        print(f"[seed] Generated one-time dev password for {email} (set {env_password_key} to override)")
    return user, True


def seed() -> None:
    if os.environ.get("FLASK_ENV", "development").strip().lower() == "production":
        print("Refusing to run dev seed script in production.", file=sys.stderr)
        sys.exit(1)

    app = create_app("development")
    with app.app_context():
        admin, _ = _get_or_create_user(
            email="maya.rao@ticketdesk.local",
            full_name="Maya Rao",
            role=UserRole.ADMIN,
            department="IT Operations",
            job_title="Head of IT Operations",
            env_password_key="SEED_ADMIN_PASSWORD",
        )
        agent, _ = _get_or_create_user(
            email="david.chen@ticketdesk.local",
            full_name="David Chen",
            role=UserRole.SUPPORT_AGENT,
            department="Service Desk",
            job_title="Senior Support Engineer",
            env_password_key="SEED_AGENT_PASSWORD",
        )
        requester, _ = _get_or_create_user(
            email="elena.rostova@ticketdesk.local",
            full_name="Elena Rostova",
            role=UserRole.REQUESTER,
            department="Finance",
            job_title="Financial Analyst",
            env_password_key="SEED_REQUESTER_PASSWORD",
        )

        samples = [
            {
                "ticket_number": "TKT-1001",
                "title": "VPN disconnects intermittently on macOS 15",
                "description": "Corporate VPN drops every 20 minutes when switching Wi-Fi access points.",
                "category": TicketCategory.NETWORK,
                "priority": TicketPriority.HIGH,
                "status": TicketStatus.IN_PROGRESS,
                "created_by": requester.id,
                "assigned_to": agent.id,
                "comment": "Captured client logs and confirmed MTU mismatch on the remote profile.",
                "reply": "Thanks! Let me know if I should test the updated profile today.",
            },
            {
                "ticket_number": "TKT-1002",
                "title": "SSO access request for quarterly reporting portal",
                "description": "Need read-only access to the Q4 finance reporting dashboard before Friday.",
                "category": TicketCategory.ACCESS_MANAGEMENT,
                "priority": TicketPriority.MEDIUM,
                "status": TicketStatus.OPEN,
                "created_by": requester.id,
                "assigned_to": None,
                "comment": None,
                "reply": None,
            },
            {
                "ticket_number": "TKT-1003",
                "title": "Shared mailbox failing to sync outgoing emails",
                "description": "Messages sent from the payroll alias stay stuck in Drafts since 08:30.",
                "category": TicketCategory.EMAIL,
                "priority": TicketPriority.CRITICAL,
                "status": TicketStatus.RESOLVED,
                "created_by": requester.id,
                "assigned_to": admin.id,
                "comment": "Refreshed SMTP relay credentials and cleared queued mail backlog.",
                "reply": "Confirmed outgoing messages are now arriving normally.",
            },
        ]

        now = datetime.now(timezone.utc)
        for sample in samples:
            existing_ticket = (
                db.session.query(Ticket)
                .filter(Ticket.ticket_number == sample["ticket_number"])
                .first()
            )
            if existing_ticket:
                continue

            ticket = Ticket(
                ticket_number=sample["ticket_number"],
                title=sample["title"],
                description=sample["description"],
                category=sample["category"],
                priority=sample["priority"],
                status=sample["status"],
                created_by=sample["created_by"],
                assigned_to=sample["assigned_to"],
                resolved_at=now if sample["status"] in {TicketStatus.RESOLVED, TicketStatus.CLOSED} else None,
            )
            db.session.add(ticket)
            db.session.flush()

            db.session.add(
                TicketStatusHistory(
                    ticket_id=ticket.id,
                    changed_by=sample["created_by"],
                    previous_status=None,
                    new_status=TicketStatus.OPEN,
                )
            )
            if sample["status"] != TicketStatus.OPEN:
                db.session.add(
                    TicketStatusHistory(
                        ticket_id=ticket.id,
                        changed_by=admin.id,
                        previous_status=TicketStatus.OPEN,
                        new_status=TicketStatus.IN_PROGRESS,
                    )
                )
            if sample["status"] == TicketStatus.RESOLVED:
                db.session.add(
                    TicketStatusHistory(
                        ticket_id=ticket.id,
                        changed_by=admin.id,
                        previous_status=TicketStatus.IN_PROGRESS,
                        new_status=TicketStatus.RESOLVED,
                    )
                )

            if sample["comment"]:
                comment = Comment(
                    ticket_id=ticket.id,
                    user_id=agent.id,
                    content=sample["comment"],
                )
                db.session.add(comment)
                db.session.flush()
                if sample["reply"]:
                    db.session.add(
                        Comment(
                            ticket_id=ticket.id,
                            user_id=requester.id,
                            parent_comment_id=comment.id,
                            content=sample["reply"],
                        )
                    )

        db.session.commit()
        print("[seed] TicketDesk development seed complete.")


if __name__ == "__main__":
    seed()
