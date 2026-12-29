import re
from typing import Any

from app.errors.exceptions import ValidationError
from app.models.ticket import TicketCategory, TicketPriority, TicketStatus

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")
MAX_PAGE_SIZE = 100
DEFAULT_PAGE_SIZE = 10
ALLOWED_SORT_FIELDS = frozenset({"created_at", "updated_at", "priority", "status", "title"})


def _ensure_dict(payload: Any) -> dict[str, Any]:
    if not isinstance(payload, dict):
        raise ValidationError({"body": ["Request body must be a valid JSON object"]})
    return payload


def _add_error(errors: dict[str, list[str]], field: str, msg: str) -> None:
    errors.setdefault(field, []).append(msg)


def _clean_str(value: Any) -> str:
    return value.strip() if isinstance(value, str) else ""


def validate_register_payload(payload: Any) -> dict[str, str]:
    data = _ensure_dict(payload)
    errors: dict[str, list[str]] = {}

    full_name = _clean_str(data.get("full_name"))
    email = _clean_str(data.get("email")).lower()
    password = data.get("password") if isinstance(data.get("password"), str) else ""
    department = _clean_str(data.get("department")) or "General"
    job_title = _clean_str(data.get("job_title")) or "Team Member"

    if len(full_name) < 2 or len(full_name) > 120:
        _add_error(errors, "full_name", "Full name must be between 2 and 120 characters.")
    if not email or len(email) > 255 or not EMAIL_REGEX.match(email):
        _add_error(errors, "email", "Enter a valid email address.")
    if len(password) < 8 or len(password) > 128:
        _add_error(errors, "password", "Password must be between 8 and 128 characters.")
    if not (any(ch.isalpha() for ch in password) and any(ch.isdigit() for ch in password)):
        _add_error(errors, "password", "Password must include at least one letter and one number.")
    if len(department) > 120:
        _add_error(errors, "department", "Department must be 120 characters or fewer.")
    if len(job_title) > 120:
        _add_error(errors, "job_title", "Job title must be 120 characters or fewer.")

    if errors:
        raise ValidationError(errors)

    return {
        "full_name": full_name,
        "email": email,
        "password": password,
        "department": department,
        "job_title": job_title,
    }


def validate_login_payload(payload: Any) -> dict[str, str]:
    data = _ensure_dict(payload)
    errors: dict[str, list[str]] = {}

    email = _clean_str(data.get("email")).lower()
    password = data.get("password") if isinstance(data.get("password"), str) else ""

    if not email or not EMAIL_REGEX.match(email):
        _add_error(errors, "email", "Enter a valid email address.")
    if not password:
        _add_error(errors, "password", "Password is required.")

    if errors:
        raise ValidationError(errors)

    return {"email": email, "password": password}


def validate_profile_update_payload(payload: Any) -> dict[str, str]:
    data = _ensure_dict(payload)
    errors: dict[str, list[str]] = {}
    cleaned: dict[str, str] = {}

    if "full_name" in data:
        full_name = _clean_str(data.get("full_name"))
        if len(full_name) < 2 or len(full_name) > 120:
            _add_error(errors, "full_name", "Full name must be between 2 and 120 characters.")
        else:
            cleaned["full_name"] = full_name

    if "department" in data:
        department = _clean_str(data.get("department"))
        if not department or len(department) > 120:
            _add_error(errors, "department", "Department must be between 1 and 120 characters.")
        else:
            cleaned["department"] = department

    if "job_title" in data:
        job_title = _clean_str(data.get("job_title"))
        if not job_title or len(job_title) > 120:
            _add_error(errors, "job_title", "Job title must be between 1 and 120 characters.")
        else:
            cleaned["job_title"] = job_title

    if errors:
        raise ValidationError(errors)
    if not cleaned:
        raise ValidationError({"body": ["Provide at least one updatable profile field."]})
    return cleaned


def _parse_enum(value: Any, enum_cls, field: str, errors: dict[str, list[str]]):
    raw = _clean_str(value).upper()
    try:
        return enum_cls(raw)
    except ValueError:
        allowed = ", ".join(item.value for item in enum_cls)
        _add_error(errors, field, f"Must be one of: {allowed}.")
        return None


def validate_create_ticket_payload(payload: Any) -> dict[str, Any]:
    data = _ensure_dict(payload)
    errors: dict[str, list[str]] = {}

    title = _clean_str(data.get("title"))
    description = _clean_str(data.get("description"))

    if len(title) < 5 or len(title) > 140:
        _add_error(errors, "title", "Title must be between 5 and 140 characters.")
    if len(description) < 10 or len(description) > 5000:
        _add_error(errors, "description", "Description must be between 10 and 5000 characters.")

    category = _parse_enum(data.get("category"), TicketCategory, "category", errors)
    priority_raw = data.get("priority", TicketPriority.MEDIUM.value)
    priority = _parse_enum(priority_raw, TicketPriority, "priority", errors)

    if errors:
        raise ValidationError(errors)

    return {
        "title": title,
        "description": description,
        "category": category,
        "priority": priority,
    }


def validate_update_ticket_payload(payload: Any) -> dict[str, Any]:
    data = _ensure_dict(payload)
    errors: dict[str, list[str]] = {}
    cleaned: dict[str, Any] = {}

    if "title" in data:
        title = _clean_str(data.get("title"))
        if len(title) < 5 or len(title) > 140:
            _add_error(errors, "title", "Title must be between 5 and 140 characters.")
        else:
            cleaned["title"] = title

    if "description" in data:
        description = _clean_str(data.get("description"))
        if len(description) < 10 or len(description) > 5000:
            _add_error(errors, "description", "Description must be between 10 and 5000 characters.")
        else:
            cleaned["description"] = description

    if "category" in data:
        category = _parse_enum(data.get("category"), TicketCategory, "category", errors)
        if category is not None:
            cleaned["category"] = category

    if "priority" in data:
        priority = _parse_enum(data.get("priority"), TicketPriority, "priority", errors)
        if priority is not None:
            cleaned["priority"] = priority

    if "assigned_to" in data:
        raw_assignee = data.get("assigned_to")
        if raw_assignee is None or (isinstance(raw_assignee, str) and not raw_assignee.strip()):
            cleaned["assigned_to"] = None
        elif isinstance(raw_assignee, str) and len(raw_assignee.strip()) <= 36:
            cleaned["assigned_to"] = raw_assignee.strip()
        else:
            _add_error(errors, "assigned_to", "Assignee must be a valid user ID or null.")

    if errors:
        raise ValidationError(errors)
    if not cleaned:
        raise ValidationError({"body": ["No valid fields provided for update."]})
    return cleaned


def validate_status_update_payload(payload: Any) -> TicketStatus:
    data = _ensure_dict(payload)
    errors: dict[str, list[str]] = {}
    status = _parse_enum(data.get("status"), TicketStatus, "status", errors)
    if errors or status is None:
        raise ValidationError(errors)
    return status


def validate_comment_payload(payload: Any) -> str:
    data = _ensure_dict(payload)
    content = _clean_str(data.get("content"))
    if len(content) < 2 or len(content) > 3000:
        raise ValidationError({"content": ["Comment must be between 2 and 3000 characters."]})
    return content


def sanitize_filename(filename: str) -> str:
    base = filename.replace("\\", "/").split("/")[-1].strip()
    cleaned = SAFE_FILENAME_RE.sub("_", base).strip("._")
    if not cleaned:
        cleaned = "attachment"
    if len(cleaned) > 180:
        if "." in cleaned:
            stem, ext = cleaned.rsplit(".", 1)
            cleaned = f"{stem[:160]}.{ext[:16]}"
        else:
            cleaned = cleaned[:180]
    return cleaned


def validate_attachment_presign_payload(
    payload: Any,
    allowed_content_types: frozenset[str],
    max_bytes: int,
) -> dict[str, Any]:
    data = _ensure_dict(payload)
    errors: dict[str, list[str]] = {}

    raw_filename = _clean_str(data.get("filename"))
    content_type = _clean_str(data.get("content_type")).lower()
    raw_size = data.get("file_size")

    if not raw_filename or len(raw_filename) > 255:
        _add_error(errors, "filename", "A valid filename (1-255 characters) is required.")
    if content_type not in allowed_content_types:
        allowed = ", ".join(sorted(allowed_content_types))
        _add_error(errors, "content_type", f"Unsupported file type. Allowed: {allowed}.")

    file_size = -1
    if isinstance(raw_size, bool) or not isinstance(raw_size, int):
        _add_error(errors, "file_size", "File size must be a positive integer in bytes.")
    else:
        file_size = raw_size
        if file_size <= 0:
            _add_error(errors, "file_size", "File size must be greater than zero.")
        elif file_size > max_bytes:
            _add_error(errors, "file_size", f"File size exceeds maximum of {max_bytes} bytes.")

    if errors:
        raise ValidationError(errors)

    return {
        "original_filename": sanitize_filename(raw_filename),
        "content_type": content_type,
        "file_size": file_size,
    }


def validate_ticket_query_params(args) -> dict[str, Any]:
    errors: dict[str, list[str]] = {}

    page = _parse_positive_int(args.get("page", "1"), "page", errors, minimum=1, maximum=10000)
    page_size = _parse_positive_int(
        args.get("page_size", str(DEFAULT_PAGE_SIZE)),
        "page_size",
        errors,
        minimum=1,
        maximum=MAX_PAGE_SIZE,
    )

    search = _clean_str(args.get("search"))[:120]
    scope = _clean_str(args.get("scope")).lower() or "all"
    if scope not in {"all", "mine", "assigned"}:
        _add_error(errors, "scope", "Scope must be one of: all, mine, assigned.")

    status = None
    if _clean_str(args.get("status")):
        status = _parse_enum(args.get("status"), TicketStatus, "status", errors)

    priority = None
    if _clean_str(args.get("priority")):
        priority = _parse_enum(args.get("priority"), TicketPriority, "priority", errors)

    category = None
    if _clean_str(args.get("category")):
        category = _parse_enum(args.get("category"), TicketCategory, "category", errors)

    sort_by = _clean_str(args.get("sort_by")).lower() or "created_at"
    if sort_by not in ALLOWED_SORT_FIELDS:
        _add_error(errors, "sort_by", f"Must be one of: {', '.join(sorted(ALLOWED_SORT_FIELDS))}.")

    sort_order = _clean_str(args.get("sort_order")).lower() or "desc"
    if sort_order not in {"asc", "desc"}:
        _add_error(errors, "sort_order", "Must be 'asc' or 'desc'.")

    assigned_to = _clean_str(args.get("assigned_to"))[:36] or None

    if errors:
        raise ValidationError(errors)

    return {
        "page": page,
        "page_size": page_size,
        "search": search,
        "scope": scope,
        "status": status,
        "priority": priority,
        "category": category,
        "assigned_to": assigned_to,
        "sort_by": sort_by,
        "sort_order": sort_order,
    }


def _parse_positive_int(
    raw: Any, field: str, errors: dict[str, list[str]], minimum: int, maximum: int
) -> int:
    try:
        value = int(str(raw).strip())
    except (TypeError, ValueError):
        _add_error(errors, field, f"{field} must be an integer.")
        return minimum
    if value < minimum or value > maximum:
        _add_error(errors, field, f"{field} must be between {minimum} and {maximum}.")
        return minimum
    return value
