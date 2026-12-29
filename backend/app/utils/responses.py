from typing import Any

from flask import jsonify


def ok(data: Any = None, message: str = "Operation completed successfully", status: int = 200):
    payload: dict[str, Any] = {
        "success": True,
        "message": message,
        "data": data if data is not None else {},
    }
    return jsonify(payload), status


def fail(message: str, status: int = 400, errors: dict[str, list[str]] | None = None):
    payload: dict[str, Any] = {
        "success": False,
        "message": message,
    }
    if errors:
        payload["errors"] = errors
    return jsonify(payload), status
