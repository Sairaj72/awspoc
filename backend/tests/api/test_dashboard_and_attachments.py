from app.models.user import UserRole
from tests.conftest import login_as, make_user


def test_dashboard_role_scoping(client, app):
    with app.app_context():
        make_user("dreq1@example.com", "Password123", UserRole.REQUESTER)
        make_user("dreq2@example.com", "Password123", UserRole.REQUESTER)
        make_user("dadmin@example.com", "Password123", UserRole.ADMIN)

    login_as(client, "dreq1@example.com", "Password123")
    client.post(
        "/api/v1/tickets",
        json={
            "title": "Printer offline on floor 3",
            "description": "Shared network printer shows offline status for all laptops.",
            "category": "HARDWARE",
            "priority": "LOW",
        },
    )
    client.post("/api/v1/auth/logout")

    login_as(client, "dreq2@example.com", "Password123")
    client.post(
        "/api/v1/tickets",
        json={
            "title": "ERP login timeout error",
            "description": "Getting 504 timeout when opening invoice approvals.",
            "category": "SOFTWARE",
            "priority": "CRITICAL",
        },
    )
    req2_summary = client.get("/api/v1/dashboard/summary").get_json()["data"]["summary"]
    assert req2_summary["total"] == 1
    client.post("/api/v1/auth/logout")

    login_as(client, "dadmin@example.com", "Password123")
    admin_summary = client.get("/api/v1/dashboard/summary").get_json()["data"]["summary"]
    assert admin_summary["total"] == 2
    assert admin_summary["critical"] == 1
    assert len(client.get("/api/v1/dashboard/by-status").get_json()["data"]["items"]) == 4
    assert len(client.get("/api/v1/dashboard/by-priority").get_json()["data"]["items"]) == 4
    assert len(client.get("/api/v1/dashboard/by-category").get_json()["data"]["items"]) == 2
    assert len(client.get("/api/v1/dashboard/recent?limit=5").get_json()["data"]["items"]) == 2


def test_attachment_presign_complete_download_and_validation(client, app):
    with app.app_context():
        make_user("att@example.com", "Password123", UserRole.REQUESTER)
        make_user("other@example.com", "Password123", UserRole.REQUESTER)

    login_as(client, "att@example.com", "Password123")
    ticket_id = client.post(
        "/api/v1/tickets",
        json={
            "title": "SSO redirect error screenshot",
            "description": "Attaching screenshot of error shown after MFA approval.",
            "category": "ACCESS_MANAGEMENT",
            "priority": "HIGH",
        },
    ).get_json()["data"]["ticket"]["id"]

    invalid = client.post(
        f"/api/v1/tickets/{ticket_id}/attachments/presign",
        json={"filename": "payload.exe", "content_type": "application/x-msdownload", "file_size": 1024},
    )
    assert invalid.status_code == 422

    presign = client.post(
        f"/api/v1/tickets/{ticket_id}/attachments/presign",
        json={"filename": "../error screen.png", "content_type": "image/png", "file_size": 4096},
    )
    assert presign.status_code == 201
    att_id = presign.get_json()["data"]["attachment"]["id"]
    assert presign.get_json()["data"]["attachment"]["original_filename"] == "error_screen.png"

    complete = client.post(
        f"/api/v1/tickets/{ticket_id}/attachments/complete",
        json={"attachment_id": att_id},
    )
    assert complete.status_code == 200
    assert complete.get_json()["data"]["attachment"]["processing_status"] == "THUMBNAIL_PENDING"

    dl = client.get(f"/api/v1/attachments/{att_id}/download")
    assert dl.status_code == 200
    assert "download_url" in dl.get_json()["data"]

    client.post("/api/v1/auth/logout")
    login_as(client, "other@example.com", "Password123")
    assert client.get(f"/api/v1/attachments/{att_id}/download").status_code == 403


def test_health_and_readiness_endpoints(client):
    assert client.get("/health").status_code == 200
    assert client.get("/api/v1/health").status_code == 200
    ready = client.get("/ready")
    assert ready.status_code == 200
    assert ready.get_json()["data"]["database"] == "connected"
