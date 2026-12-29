from app.models.user import UserRole
from tests.conftest import login_as, make_user


def test_end_to_end_ticket_workflow(client, app):
    with app.app_context():
        make_user("agent_flow@example.com", "Password123", UserRole.SUPPORT_AGENT, "Flow Agent")

    # 1. Register requester
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Jordan Blake",
            "email": "jordan@example.com",
            "password": "Password123",
            "department": "Operations",
            "job_title": "Coordinator",
        },
    )
    assert reg.status_code == 201

    # 2. Create ticket
    ticket_id = client.post(
        "/api/v1/tickets",
        json={
            "title": "Unable to export monthly CSV report",
            "description": "Export button hangs indefinitely on reports larger than 500 rows.",
            "category": "SOFTWARE",
            "priority": "HIGH",
        },
    ).get_json()["data"]["ticket"]["id"]

    # 3. View & update ticket metadata while OPEN
    assert client.get(f"/api/v1/tickets/{ticket_id}").status_code == 200
    upd = client.put(f"/api/v1/tickets/{ticket_id}", json={"priority": "CRITICAL"})
    assert upd.status_code == 200
    assert upd.get_json()["data"]["ticket"]["priority"] == "CRITICAL"

    # 4. Comment on ticket
    comment_id = client.post(
        f"/api/v1/tickets/{ticket_id}/comments",
        json={"content": "Affects the 1st-of-month reconciliation deadline."},
    ).get_json()["data"]["comment"]["id"]

    # 5. Agent signs in, replies, and advances status to RESOLVED
    client.post("/api/v1/auth/logout")
    login_as(client, "agent_flow@example.com", "Password123")
    reply = client.post(
        f"/api/v1/comments/{comment_id}/replies",
        json={"content": "Increased query timeout and cleared stalled worker."},
    )
    assert reply.status_code == 201

    assert (
        client.patch(f"/api/v1/tickets/{ticket_id}/status", json={"status": "IN_PROGRESS"}).status_code
        == 200
    )
    assert (
        client.patch(f"/api/v1/tickets/{ticket_id}/status", json={"status": "RESOLVED"}).status_code
        == 200
    )

    # 6. Dashboard reflects resolved count and status history has 3 entries
    summary = client.get("/api/v1/dashboard/summary").get_json()["data"]["summary"]
    assert summary["resolved"] == 1
    details = client.get(f"/api/v1/tickets/{ticket_id}").get_json()["data"]["ticket"]
    assert len(details["status_history"]) == 3

    # 7. Logout
    assert client.post("/api/v1/auth/logout").status_code == 200
    assert client.get("/api/v1/auth/me").status_code == 401
