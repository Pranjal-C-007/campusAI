from datetime import datetime
from typing import Dict, List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.bus import BusRoute
from app.models.course import Course, CourseEnrollment
from app.models.event import CampusEvent
from app.models.lost_found import LostFoundMatch
from app.models.navigation import CampusLocation
from app.models.notice import Notice
from app.models.notification import Notification
from app.models.room import Room
from app.models.user import User
from app.routes.rooms import calculate_room_status
from app.schemas.course_event import CourseCreate, CourseOut, EventCreate
from app.schemas.notification import NotificationCreate
from app.services import notification_service


def serialize_course(course: Course, current_user_id: int) -> CourseOut:
    active_enrollments = [e for e in course.enrollments if e.status == "ACTIVE"]
    return CourseOut(
        id=course.id,
        code=course.code,
        title=course.title,
        description=course.description,
        department_id=course.department_id,
        department_code=course.department.code if course.department else None,
        faculty_id=course.faculty_id,
        faculty_name=course.faculty.full_name if course.faculty else None,
        semester=course.semester,
        credits=course.credits,
        schedule_info=course.schedule_info,
        room_code=course.room_code,
        is_active=course.is_active,
        enrolled_count=len(active_enrollments),
        is_enrolled=any(e.student_id == current_user_id for e in active_enrollments),
    )


def list_courses(db: Session, current_user: User, enrolled_only: bool = False) -> List[CourseOut]:
    courses = db.query(Course).filter(Course.is_active == True).order_by(Course.code.asc()).all()
    items = [serialize_course(c, current_user.id) for c in courses]
    if enrolled_only:
        return [c for c in items if c.is_enrolled or c.faculty_id == current_user.id]
    return items


def create_course(db: Session, req: CourseCreate, current_user: User) -> CourseOut:
    existing = db.query(Course).filter(Course.code == req.code.upper().strip()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Course code already exists.")

    course = Course(
        code=req.code.upper().strip(),
        title=req.title.strip(),
        description=req.description,
        department_id=req.department_id or current_user.department_id,
        faculty_id=current_user.id if current_user.role == "FACULTY" else None,
        semester=req.semester,
        credits=req.credits,
        schedule_info=req.schedule_info,
        room_code=req.room_code,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return serialize_course(course, current_user.id)


def enroll_in_course(db: Session, course_id: int, current_user: User) -> Dict:
    course = db.query(Course).filter(Course.id == course_id, Course.is_active == True).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")

    existing = (
        db.query(CourseEnrollment)
        .filter(CourseEnrollment.course_id == course_id, CourseEnrollment.student_id == current_user.id)
        .first()
    )
    if existing:
        if existing.status == "ACTIVE":
            return {"message": f"Already enrolled in {course.code}", "course_id": course.id}
        existing.status = "ACTIVE"
        db.commit()
        return {"message": f"Re-enrolled in {course.code}", "course_id": course.id}

    db.add(CourseEnrollment(course_id=course_id, student_id=current_user.id))
    db.commit()
    return {"message": f"Enrolled in {course.code}", "course_id": course.id}


def list_upcoming_events(db: Session, limit: int = 20, include_past: bool = False) -> List[CampusEvent]:
    query = db.query(CampusEvent).filter(CampusEvent.is_published == True)
    if not include_past:
        query = query.filter(CampusEvent.event_date >= datetime.utcnow())
    return query.order_by(CampusEvent.event_date.asc()).limit(limit).all()


async def create_event(db: Session, req: EventCreate, current_user: User) -> CampusEvent:
    event = CampusEvent(
        title=req.title.strip(),
        description=req.description,
        event_type=req.event_type,
        event_date=req.event_date,
        end_date=req.end_date,
        registration_deadline=req.registration_deadline,
        venue=req.venue,
        department_id=req.department_id or current_user.department_id,
        course_id=req.course_id,
        organizer_id=current_user.id,
        target_audience=req.target_audience,
        is_published=True,
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    if req.notify_users:
        notif_req = NotificationCreate(
            title=f"Upcoming {event.event_type.title()}: {event.title}",
            message=f"{event.venue or 'Campus'} • {event.event_date.strftime('%d %b %Y, %I:%M %p')}",
            notification_type="DEADLINE" if event.event_type == "DEADLINE" else "EVENT",
            priority="IMPORTANT" if event.event_type in ("DEADLINE", "EXAM") else "NORMAL",
            target_type="COURSE" if event.course_id else ("DEPARTMENT" if event.department_id else "ALL"),
            target_id=event.course_id or event.department_id,
            link_url="/student/notices",
        )
        await notification_service.create_and_dispatch_notifications(db, notif_req, sender=current_user)

    return event


def build_dashboard_summary(db: Session, current_user: User) -> Dict:
    total_students = db.query(User).filter(User.role == "STUDENT", User.is_active == True).count()
    total_faculty = db.query(User).filter(User.role == "FACULTY", User.is_active == True).count()
    all_courses = list_courses(db, current_user, enrolled_only=False)
    enrolled_courses = [c for c in all_courses if c.is_enrolled or c.faculty_id == current_user.id]

    upcoming_events = list_upcoming_events(db, limit=6, include_past=False)
    recent_announcements = (
        db.query(Notice)
        .filter(Notice.is_published == True)
        .order_by(Notice.created_at.desc())
        .limit(5)
        .all()
    )
    recent_notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(6)
        .all()
    )
    unread_notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == False)
        .count()
    )
    bus_routes = db.query(BusRoute).all()
    campus_locations = db.query(CampusLocation).count()
    resolved_matches = db.query(LostFoundMatch).filter(LostFoundMatch.status == "CONFIRMED").count()
    active_notices_count = db.query(Notice).filter(Notice.is_published == True).count()

    active_rooms = db.query(Room).filter(Room.is_active == True).all()
    available_rooms = sum(1 for r in active_rooms if calculate_room_status(r, db)["status"] == "AVAILABLE")

    dept = current_user.department
    return {
        "user": {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "email": current_user.email,
            "role": current_user.role,
            "department_id": current_user.department_id,
            "department_code": dept.code if dept else None,
            "department_name": dept.name if dept else None,
        },
        "stats": {
            "total_students": total_students,
            "total_faculty": total_faculty,
            "enrolled_courses": len(enrolled_courses),
            "total_courses": len(all_courses),
            "upcoming_events": len(upcoming_events),
            "active_announcements": active_notices_count,
            "unread_notifications": unread_notifications,
            "active_bus_routes": len(bus_routes),
            "campus_locations": campus_locations,
            "available_rooms": available_rooms,
            "total_rooms": len(active_rooms),
            "resolved_matches": resolved_matches,
        },
        "courses": enrolled_courses if enrolled_courses else all_courses[:4],
        "upcoming_events": upcoming_events,
        "recent_announcements": recent_announcements,
        "recent_notifications": recent_notifications,
        "bus_routes": bus_routes,
    }
