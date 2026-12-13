import os
import tempfile
from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient

# Point DATABASE_URL to an isolated temporary SQLite file before importing app
_TEST_DB_FILE = os.path.join(tempfile.gettempdir(), "campuspilot_test.db")
if os.path.exists(_TEST_DB_FILE):
    os.remove(_TEST_DB_FILE)
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_FILE}"

from app.database.connection import SessionLocal, init_db  # noqa: E402
from app.database.seed import seed_database  # noqa: E402
from app.main import app  # noqa: E402
from app.models.course import Course  # noqa: E402
from app.models.user import Department, User  # noqa: E402


@pytest.fixture(scope="module")
def client():
    init_db()
    seed_database()
    with TestClient(app) as test_client:
        yield test_client
    if os.path.exists(_TEST_DB_FILE):
        try:
            os.remove(_TEST_DB_FILE)
        except OSError:
            pass


def _login(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_health_and_root(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["database"] == "connected"
    assert "X-Process-Time-Ms" in res.headers


def test_health_returns_200_when_db_unavailable(client: TestClient, monkeypatch):
    class BrokenSession:
        def execute(self, *_args, **_kwargs):
            raise RuntimeError("Simulated DB outage")

        def close(self):
            pass

    monkeypatch.setattr("app.main.SessionLocal", lambda: BrokenSession())
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["database"] == "unavailable"


def test_validation_and_auth_error_middleware(client: TestClient):
    # Invalid notification payload triggers centralized 422 handler
    token = _login(client, "sharma@campus.edu", "Faculty@123")
    res = client.post(
        "/api/notifications",
        headers={"Authorization": f"Bearer {token}"},
        json={"title": "A", "message": "x", "target_type": "COURSE"},
    )
    assert res.status_code == 422
    body = res.json()
    assert body["error"] == "validation_error"
    assert isinstance(body["errors"], list)

    # Unauthorized request triggers structured 401 handler
    unauth = client.get("/api/dashboard/summary")
    assert unauth.status_code == 401
    assert unauth.json()["error"] == "http_error"


def test_dashboard_courses_and_events(client: TestClient):
    student_token = _login(client, "rahul@campus.edu", "Student@123")
    headers = {"Authorization": f"Bearer {student_token}"}

    summary_res = client.get("/api/dashboard/summary", headers=headers)
    assert summary_res.status_code == 200, summary_res.text
    summary = summary_res.json()
    assert summary["user"]["email"] == "rahul@campus.edu"
    assert summary["stats"]["enrolled_courses"] >= 1
    assert len(summary["upcoming_events"]) >= 1
    assert len(summary["recent_announcements"]) >= 1
    assert len(summary["recent_notifications"]) >= 1

    courses_res = client.get("/api/courses", headers=headers)
    assert courses_res.status_code == 200
    assert any(c["code"] == "CS601" for c in courses_res.json())

    # Faculty creates a new event with notification dispatch
    faculty_token = _login(client, "sharma@campus.edu", "Faculty@123")
    evt_res = client.post(
        "/api/events",
        headers={"Authorization": f"Bearer {faculty_token}"},
        json={
            "title": "Midterm Review Session",
            "description": "Live Q&A and syllabus recap.",
            "event_type": "SEMINAR",
            "event_date": (datetime.utcnow() + timedelta(days=3)).isoformat(),
            "venue": "Room A-204",
            "notify_users": True,
        },
    )
    assert evt_res.status_code == 201, evt_res.text
    assert evt_res.json()["title"] == "Midterm Review Session"


def test_notifications_targeting_crud_and_realtime_ws(client: TestClient):
    faculty_token = _login(client, "sharma@campus.edu", "Faculty@123")
    student_token = _login(client, "rahul@campus.edu", "Student@123")
    fac_headers = {"Authorization": f"Bearer {faculty_token}"}
    stud_headers = {"Authorization": f"Bearer {student_token}"}

    db = SessionLocal()
    try:
        rahul = db.query(User).filter(User.email == "rahul@campus.edu").first()
        cs601 = db.query(Course).filter(Course.code == "CS601").first()
        cse = db.query(Department).filter(Department.code == "CSE").first()
    finally:
        db.close()

    # Student cannot broadcast to ALL
    forbidden = client.post(
        "/api/notifications",
        headers=stud_headers,
        json={"title": "Test", "message": "Unauthorized broadcast", "target_type": "ALL"},
    )
    assert forbidden.status_code == 403

    # Faculty targets a COURSE
    course_notif = client.post(
        "/api/notifications",
        headers=fac_headers,
        json={
            "title": "CS601 Assignment Update",
            "message": "Submit lab 4 before Friday 5 PM.",
            "notification_type": "COURSE_UPDATE",
            "priority": "IMPORTANT",
            "target_type": "COURSE",
            "target_id": cs601.id,
        },
    )
    assert course_notif.status_code == 201, course_notif.text
    assert course_notif.json()["recipient_count"] >= 2

    # Faculty targets a DEPARTMENT
    dept_notif = client.post(
        "/api/notifications",
        headers=fac_headers,
        json={
            "title": "CSE Department Seminar",
            "message": "All CSE members invited to Seminar Hall.",
            "target_type": "DEPARTMENT",
            "target_id": cse.id,
        },
    )
    assert dept_notif.status_code == 201
    assert dept_notif.json()["recipient_count"] >= 2

    # Realtime WebSocket receives notification:new for a single USER target
    with client.websocket_connect(f"/api/notifications/ws?token={student_token}") as ws:
        connected_msg = ws.receive_json()
        assert connected_msg["event"] == "connected"
        assert connected_msg["user_id"] == rahul.id

        ws.send_text("ping")
        assert ws.receive_json()["event"] == "pong"

        single_notif = client.post(
            "/api/notifications",
            headers=fac_headers,
            json={
                "title": "Direct Realtime Alert",
                "message": "Your project proposal has been approved!",
                "target_type": "USER",
                "user_id": rahul.id,
                "channels": ["IN_APP", "EMAIL"],
            },
        )
        assert single_notif.status_code == 201
        created_id = single_notif.json()["notifications"][0]["id"]

        pushed = ws.receive_json()
        assert pushed["event"] == "notification:new"
        assert pushed["data"]["id"] == created_id
        assert pushed["data"]["title"] == "Direct Realtime Alert"

    # Unread count & mark read & delete
    unread_res = client.get("/api/notifications/unread-count", headers=stud_headers)
    assert unread_res.status_code == 200
    assert unread_res.json()["unread_count"] >= 1

    mark_res = client.put(f"/api/notifications/{created_id}/read", headers=stud_headers)
    assert mark_res.status_code == 200

    del_res = client.delete(f"/api/notifications/{created_id}", headers=stud_headers)
    assert del_res.status_code == 200

    mark_all_res = client.put("/api/notifications/read-all", headers=stud_headers)
    assert mark_all_res.status_code == 200
    assert client.get("/api/notifications/unread-count", headers=stud_headers).json()["unread_count"] == 0

    clear_res = client.delete("/api/notifications", headers=stud_headers)
    assert clear_res.status_code == 200
