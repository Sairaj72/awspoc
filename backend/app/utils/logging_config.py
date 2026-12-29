import json
import logging
import re
from datetime import datetime, timezone

_REDACT_KEY_PATTERN = re.compile(
    r"(password|passwd|secret|token|authorization|cookie|csrf|session)", re.IGNORECASE
)


class StructuredJsonFormatter(logging.Formatter):
    """Formats logs as structured JSON while redacting sensitive field names."""

    def format(self, record: logging.LogRecord) -> str:
        entry: dict[str, object] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        for key in ("request_id", "method", "path", "status", "duration_ms", "remote_addr"):
            value = getattr(record, key, None)
            if value is not None:
                entry[key] = value
        extra_meta = getattr(record, "meta", None)
        if isinstance(extra_meta, dict):
            entry["meta"] = {
                k: ("[REDACTED]" if _REDACT_KEY_PATTERN.search(str(k)) else v)
                for k, v in extra_meta.items()
            }
        return json.dumps(entry, default=str)


def configure_logging(level: str = "INFO") -> None:
    root = logging.getLogger()
    root.setLevel(getattr(logging, level.upper(), logging.INFO))
    handler = logging.StreamHandler()
    handler.setFormatter(StructuredJsonFormatter())
    root.handlers = [handler]
