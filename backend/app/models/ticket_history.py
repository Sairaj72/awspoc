from datetime import datetime, timezone
import uuid

from sqlalchemy import DateTime, Enum as SAEnum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.extensions import db
from app.models.ticket import TicketStatus


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class TicketStatusHistory(db.Model):
    __tablename__ = "ticket_status_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ticket_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    changed_by: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    previous_status: Mapped[TicketStatus | None] = mapped_column(
        SAEnum(TicketStatus, name="ticket_status", native_enum=False),
        nullable=True,
    )
    new_status: Mapped[TicketStatus] = mapped_column(
        SAEnum(TicketStatus, name="ticket_status", native_enum=False),
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, index=True
    )

    ticket = relationship("Ticket", back_populates="status_history")
    actor = relationship("User")

    def to_dict(self) -> dict[str, object]:
        return {
            "id": self.id,
            "ticket_id": self.ticket_id,
            "changed_by": self.changed_by,
            "changed_by_name": self.actor.full_name if self.actor else "Unknown",
            "previous_status": self.previous_status.value if self.previous_status else None,
            "new_status": self.new_status.value,
            "created_at": self.created_at.isoformat(),
        }
