import os

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

from app.config import CONFIG_BY_NAME
from app.errors.handlers import register_error_handlers
from app.extensions import db, migrate
from app.middleware.auth import register_auth_loader
from app.middleware.request_context import register_request_context
from app.routes.attachments import attachments_bp
from app.routes.auth import auth_bp
from app.routes.comments import comments_bp
from app.routes.dashboard import dashboard_bp
from app.routes.health import health_bp
from app.routes.tickets import tickets_bp
from app.routes.users import users_bp
from app.utils.logging_config import configure_logging


def create_app(config_name: str | None = None) -> Flask:
    load_dotenv()
    resolved_name = (config_name or os.environ.get("FLASK_ENV") or "development").strip().lower()
    config_cls = CONFIG_BY_NAME.get(resolved_name, CONFIG_BY_NAME["development"])

    app = Flask(__name__)
    app.config.from_object(config_cls)

    if resolved_name == "production" and not os.environ.get("SECRET_KEY"):
        raise RuntimeError("SECRET_KEY environment variable must be set in production")

    configure_logging(app.config.get("LOG_LEVEL", "INFO"))

    db.init_app(app)
    migrate.init_app(app, db)

    # Ensure models are imported for Alembic metadata discovery
    from app import models as _models  # noqa: F401

    allowed_origins = app.config.get("CORS_ALLOWED_ORIGINS", [])
    if allowed_origins:
        CORS(
            app,
            resources={r"/api/*": {"origins": allowed_origins}},
            supports_credentials=True,
            allow_headers=["Content-Type", "X-CSRF-Token", "X-Request-ID", "Authorization"],
            expose_headers=["X-Request-ID"],
            methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        )

    register_request_context(app)
    register_auth_loader(app)
    register_error_handlers(app)

    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(tickets_bp)
    app.register_blueprint(comments_bp)
    app.register_blueprint(attachments_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(users_bp)

    return app
