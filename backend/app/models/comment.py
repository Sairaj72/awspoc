from datetime import datetime, timezone
import uuid

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.extensions import db


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Comment(db.Model):
    __tablename__ = "comments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ticket_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    parent_comment_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("comments.id", ondelete="CASCADE"), nullable=True, index=True
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    ticket = relationship("Ticket", back_populates="comments")
    author = relationship("User")
    replies = relationship(
        "Comment",
        cascade="all, delete-orphan",
        order_by="Comment.created_at.asc()",
    )

    def to_dict(self, include_replies: bool = False) -> dict[str, object]:
        data: dict[str, object] = {
            "id": self.id,
            "ticket_id": self.ticket_id,
            "user_id": self.user_id,
            "author_name": self.author.full_name if self.author else "Unknown",
            "author_role": self.author.role.value if self.author else "REQUESTER",
            "parent_comment_id": self.parent_comment_id,
            "content": self.content,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }
        if include_replies:
            data["replies"] = [r.to_dict(include_replies=False) for r in self.replies]
        return data
