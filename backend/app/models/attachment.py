from datetime import datetime, timezone
from enum import Enum
import uuid

from sqlalchemy import BigInteger, DateTime, Enum as SAEnum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.extensions import db


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class AttachmentStatus(str, Enum):
    PENDING = "PENDING"
    READY = "READY"
    THUMBNAIL_PENDING = "THUMBNAIL_PENDING"
    FAILED = "FAILED"


class Attachment(db.Model):
    __tablename__ = "attachments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    ticket_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    uploaded_by: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    object_key: Mapped[str] = mapped_column(String(512), nullable=False, unique=True)
    content_type: Mapped[str] = mapped_column(String(120), nullable=False)
    file_size: Mapped[int] = mapped_column(BigInteger, nullable=False)
    thumbnail_key: Mapped[str | None] = mapped_column(String(512), nullable=True)
    processing_status: Mapped[AttachmentStatus] = mapped_column(
        SAEnum(AttachmentStatus, name="attachment_status", native_enum=False),
        nullable=False,
        default=AttachmentStatus.PENDING,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    ticket = relationship("Ticket", back_populates="attachments")
    uploader = relationship("User")

    def to_dict(self) -> dict[str, object]:
        return {
            "id": self.id,
            "ticket_id": self.ticket_id,
            "uploaded_by": self.uploaded_by,
            "uploaded_by_name": self.uploader.full_name if self.uploader else "Unknown",
            "original_filename": self.original_filename,
            "object_key": self.object_key,
            "content_type": self.content_type,
            "file_size": self.file_size,
            "thumbnail_key": self.thumbnail_key,
            "processing_status": self.processing_status.value,
            "created_at": self.created_at.isoformat(),
        }
