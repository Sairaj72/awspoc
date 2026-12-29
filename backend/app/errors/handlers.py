import logging

from flask import Flask
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from werkzeug.exceptions import HTTPException

from app.errors.exceptions import AppError
from app.utils.responses import fail

logger = logging.getLogger(__name__)


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(AppError)
    def handle_app_error(exc: AppError):
        return fail(exc.message, status=exc.status_code, errors=exc.errors or None)

    @app.errorhandler(IntegrityError)
    def handle_integrity_error(_exc: IntegrityError):
        return fail("A database constraint prevented this operation.", status=409)

    @app.errorhandler(SQLAlchemyError)
    def handle_db_error(exc: SQLAlchemyError):
        logger.error("Database operation failed", extra={"meta": {"error_type": type(exc).__name__}})
        return fail("A database error occurred.", status=500)

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc: HTTPException):
        return fail(exc.description or exc.name, status=exc.code or 500)

    @app.errorhandler(Exception)
    def handle_unexpected(exc: Exception):
        logger.exception("Unhandled server error", extra={"meta": {"error_type": type(exc).__name__}})
        return fail("An unexpected internal error occurred.", status=500)
