from sqlalchemy.orm import Session
from app.models.user import User
from app.schemas.course_event import CourseCreate, EventCreate
from app.services import dashboard_service


def get_dashboard_summary(current_user: User, db: Session):
    return dashboard_service.build_dashboard_summary(db, current_user)


def list_courses(current_user: User, db: Session, enrolled_only: bool = False):
    return dashboard_service.list_courses(db, current_user, enrolled_only=enrolled_only)


def create_course(req: CourseCreate, current_user: User, db: Session):
    return dashboard_service.create_course(db, req, current_user)


def enroll_course(course_id: int, current_user: User, db: Session):
    return dashboard_service.enroll_in_course(db, course_id, current_user)


def list_events(db: Session, limit: int = 20, include_past: bool = False):
    return dashboard_service.list_upcoming_events(db, limit=limit, include_past=include_past)


async def create_event(req: EventCreate, current_user: User, db: Session):
    return await dashboard_service.create_event(db, req, current_user)
