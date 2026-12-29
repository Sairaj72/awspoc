from app.models.user import UserRole
from tests.conftest import login_as, make_user


def test_ticket_crud_filtering_and_rbac(client, app):
    with app.app_context():
        make_user("req1@example.com", "Password123", UserRole.REQUESTER, "Req One")
        make_user("req2@example.com", "Password123", UserRole.REQUESTER, "Req Two")
        agent = make_user("agent@example.com", "Password123", UserRole.SUPPORT_AGENT, "Agent One")
        make_user("admin@example.com", "Password123", UserRole.ADMIN, "Admin One")
        agent_id = agent.id

    # Requester 1 creates a ticket
    login_as(client, "req1@example.com", "Password123")
    created = client.post(
        "/api/v1/tickets",
        json={
            "title": "Cannot connect to office Wi-Fi",
            "description": "Authentication loop occurs on corporate SSID since morning.",
            "category": "NETWORK",
            "priority": "HIGH",
        },
    )
    assert created.status_code == 201
    ticket_id = created.get_json()["data"]["ticket"]["id"]

    # Requester 1 cannot update status
    forbidden_status = client.patch(
        f"/api/v1/tickets/{ticket_id}/status", json={"status": "IN_PROGRESS"}
    )
    assert forbidden_status.status_code == 403

    # Requester 2 cannot view Requester 1's ticket (IDOR protection)
    client.post("/api/v1/auth/logout")
    login_as(client, "req2@example.com", "Password123")
    idor = client.get(f"/api/v1/tickets/{ticket_id}")
    assert idor.status_code == 403
    listed_req2 = client.get("/api/v1/tickets").get_json()["data"]["items"]
    assert listed_req2 == []

    # Agent can view, assign, filter, and advance status sequentially
    client.post("/api/v1/auth/logout")
    login_as(client, "agent@example.com", "Password123")
    filtered = client.get("/api/v1/tickets?priority=HIGH&search=Wi-Fi&page=1&page_size=10")
    assert filtered.status_code == 200
    assert len(filtered.get_json()["data"]["items"]) == 1

    updated = client.put(f"/api/v1/tickets/{ticket_id}", json={"assigned_to": agent_id})
    assert updated.status_code == 200
    assert updated.get_json()["data"]["ticket"]["assigned_to"] == agent_id

    bad_jump = client.patch(f"/api/v1/tickets/{ticket_id}/status", json={"status": "CLOSED"})
    assert bad_jump.status_code == 409

    ok_status = client.patch(f"/api/v1/tickets/{ticket_id}/status", json={"status": "IN_PROGRESS"})
    assert ok_status.status_code == 200
    assert ok_status.get_json()["data"]["ticket"]["status"] == "IN_PROGRESS"

    # Agent cannot delete tickets
    assert client.delete(f"/api/v1/tickets/{ticket_id}").status_code == 403

    # Admin can delete tickets
    client.post("/api/v1/auth/logout")
    login_as(client, "admin@example.com", "Password123")
    assert client.delete(f"/api/v1/tickets/{ticket_id}").status_code == 200


def test_comments_and_threaded_replies(client, app):
    with app.app_context():
        make_user("owner@example.com", "Password123", UserRole.REQUESTER, "Owner")
        make_user("agent2@example.com", "Password123", UserRole.SUPPORT_AGENT, "Agent Two")

    login_as(client, "owner@example.com", "Password123")
    ticket_id = client.post(
        "/api/v1/tickets",
        json={
            "title": "Monitor flickering via dock",
            "description": "External 4K display flickers whenever USB-C hub charges laptop.",
            "category": "HARDWARE",
            "priority": "MEDIUM",
        },
    ).get_json()["data"]["ticket"]["id"]

    c_resp = client.post(
        f"/api/v1/tickets/{ticket_id}/comments",
        json={"content": "Tried a second HDMI cable and the issue persists."},
    )
    assert c_resp.status_code == 201
    comment_id = c_resp.get_json()["data"]["comment"]["id"]

    client.post("/api/v1/auth/logout")
    login_as(client, "agent2@example.com", "Password123")
    r_resp = client.post(
        f"/api/v1/comments/{comment_id}/replies",
        json={"content": "Replacing dock firmware resolved similar reports. Sending update link."},
    )
    assert r_resp.status_code == 201

    thread = client.get(f"/api/v1/tickets/{ticket_id}/comments").get_json()["data"]["comments"]
    assert len(thread) == 1
    assert len(thread[0]["replies"]) == 1
