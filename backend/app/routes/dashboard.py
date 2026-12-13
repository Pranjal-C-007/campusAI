from typing import List
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user, require_role
from app.controllers import dashboard_controller
from app.database.connection import get_db
from app.models.user import User
from app.schemas.course_event import (
    CourseCreate,
    CourseOut,
    DashboardSummaryOut,
    EventCreate,
    EventOut,
)

dashboard_router = APIRouter(prefix="/dashboard", tags=["Dashboard"])
courses_router = APIRouter(prefix="/courses", tags=["Courses"])
events_router = APIRouter(prefix="/events", tags=["Events & Deadlines"])


@dashboard_router.get("/summary", response_model=DashboardSummaryOut)
def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return dashboard_controller.get_dashboard_summary(current_user, db)


@courses_router.get("", response_model=List[CourseOut])
def get_courses(
    enrolled_only: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return dashboard_controller.list_courses(current_user, db, enrolled_only=enrolled_only)


@courses_router.post("", response_model=CourseOut, status_code=status.HTTP_201_CREATED)
def create_course(
    req: CourseCreate,
    current_user: User = Depends(require_role(["FACULTY", "ADMIN"])),
    db: Session = Depends(get_db),
):
    return dashboard_controller.create_course(req, current_user, db)


@courses_router.post("/{course_id}/enroll")
def enroll_in_course(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return dashboard_controller.enroll_course(course_id, current_user, db)


@events_router.get("", response_model=List[EventOut])
def get_events(
    limit: int = Query(default=20, ge=1, le=100),
    include_past: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    return dashboard_controller.list_events(db, limit=limit, include_past=include_past)


@events_router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
async def create_event(
    req: EventCreate,
    current_user: User = Depends(require_role(["FACULTY", "ADMIN"])),
    db: Session = Depends(get_db),
):
    return await dashboard_controller.create_event(req, current_user, db)
