import uuid
from datetime import datetime
from typing import Dict, List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.course import Course, CourseEnrollment
from app.models.notification import Notification
from app.models.user import Department, User
from app.schemas.notification import NotificationCreate
from app.services.notification_channels import NotificationPayload, channel_dispatcher
from app.services.websocket_manager import ws_manager


def resolve_recipients(db: Session, req: NotificationCreate) -> Tuple[List[User], str]:
    """Resolve target audience (USER, COURSE, DEPARTMENT, ROLE, ALL) into active User rows."""
    if req.target_type == "USER":
        uid = req.user_id if req.user_id is not None else req.target_id
        user = db.query(User).filter(User.id == uid, User.is_active == True).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target user not found or inactive.")
        return [user], user.full_name

    if req.target_type == "COURSE":
        course = db.query(Course).filter(Course.id == req.target_id, Course.is_active == True).first()
        if not course:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target course not found.")
        student_ids = [
            row.student_id
            for row in db.query(CourseEnrollment)
            .filter(CourseEnrollment.course_id == course.id, CourseEnrollment.status == "ACTIVE")
            .all()
        ]
        if course.faculty_id and course.faculty_id not in student_ids:
            student_ids.append(course.faculty_id)
        if not student_ids:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active users enrolled in this course.")
        users = db.query(User).filter(User.id.in_(student_ids), User.is_active == True).all()
        return users, f"{course.code} - {course.title}"

    if req.target_type == "DEPARTMENT":
        dept = db.query(Department).filter(Department.id == req.target_id).first()
        if not dept:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target department not found.")
        users = db.query(User).filter(User.department_id == dept.id, User.is_active == True).all()
        if not users:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active users in this department.")
        return users, f"{dept.code} ({dept.name})"

    if req.target_type == "ROLE":
        role_upper = (req.target_role or "").upper().strip()
        if role_upper not in {"STUDENT", "FACULTY", "ADMIN"}:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid role target.")
        users = db.query(User).filter(User.role == role_upper, User.is_active == True).all()
        return users, role_upper

    # target_type == "ALL"
    users = db.query(User).filter(User.is_active == True).all()
    return users, "ALL"


async def create_and_dispatch_notifications(
    db: Session,
    req: NotificationCreate,
    sender: Optional[User] = None,
) -> Dict:
    recipients, target_label = resolve_recipients(db, req)
    batch_id = uuid.uuid4().hex[:16]
    channels = req.channels or ["IN_APP"]
    primary_channel = channels[0]

    created_rows: List[Notification] = []
    for recipient in recipients:
        notif = Notification(
            user_id=recipient.id,
            sender_id=sender.id if sender else None,
            title=req.title.strip(),
            message=req.message.strip(),
            notification_type=req.notification_type.upper(),
            priority=req.priority,
            target_type=req.target_type,
            target_id=req.target_id if req.target_type != "USER" else recipient.id,
            target_label=target_label,
            channel=primary_channel,
            delivery_status="DELIVERED",
            batch_id=batch_id,
            link_url=req.link_url,
            is_read=False,
        )
        db.add(notif)
        created_rows.append(notif)

    db.commit()
    for notif in created_rows:
        db.refresh(notif)

    recipient_map = {u.id: u for u in recipients}
    payloads = [
        NotificationPayload(
            notification_id=n.id,
            recipient_id=n.user_id,
            recipient_email=recipient_map[n.user_id].email,
            recipient_name=recipient_map[n.user_id].full_name,
            title=n.title,
            message=n.message,
            notification_type=n.notification_type,
            priority=n.priority,
            target_type=n.target_type,
            target_label=n.target_label,
            link_url=n.link_url,
            created_at_iso=n.created_at.isoformat(),
            is_read=n.is_read,
        )
        for n in created_rows
    ]

    dispatched = await channel_dispatcher.dispatch(channels, payloads)
    return {
        "batch_id": batch_id,
        "recipient_count": len(created_rows),
        "target_type": req.target_type,
        "target_label": target_label,
        "channels_dispatched": dispatched,
        "notifications": created_rows,
    }


def list_user_notifications(
    db: Session,
    user_id: int,
    unread_only: bool = False,
    limit: int = 50,
    offset: int = 0,
) -> List[Notification]:
    query = db.query(Notification).filter(Notification.user_id == user_id)
    if unread_only:
        query = query.filter(Notification.is_read == False)
    return query.order_by(Notification.created_at.desc(), Notification.id.desc()).offset(offset).limit(limit).all()


def get_unread_count(db: Session, user_id: int) -> int:
    return (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read == False)
        .count()
    )


async def mark_notification_read(db: Session, user_id: int, notification_id: int) -> Notification:
    notif = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == user_id,
    ).first()
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    if not notif.is_read:
        notif.is_read = True
        notif.read_at = datetime.utcnow()
        db.commit()
        db.refresh(notif)
        await ws_manager.send_to_user(user_id, {"event": "notification:read", "data": {"id": notif.id}})
    return notif


async def mark_all_notifications_read(db: Session, user_id: int) -> int:
    now = datetime.utcnow()
    updated = (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read == False)
        .update({"is_read": True, "read_at": now})
    )
    db.commit()
    await ws_manager.send_to_user(user_id, {"event": "notification:read_all", "data": {"count": updated}})
    return updated


async def delete_user_notification(db: Session, user_id: int, notification_id: int) -> None:
    notif = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == user_id,
    ).first()
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    db.delete(notif)
    db.commit()
    await ws_manager.send_to_user(user_id, {"event": "notification:deleted", "data": {"id": notification_id}})


async def clear_read_notifications(db: Session, user_id: int) -> int:
    deleted = (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read == True)
        .delete()
    )
    db.commit()
    await ws_manager.send_to_user(user_id, {"event": "notification:cleared_read", "data": {"count": deleted}})
    return deleted


def get_notification_targets(db: Session) -> Dict:
    courses = db.query(Course).filter(Course.is_active == True).order_by(Course.code.asc()).all()
    departments = db.query(Department).order_by(Department.code.asc()).all()
    users = db.query(User).filter(User.is_active == True).order_by(User.full_name.asc()).limit(100).all()
    return {
        "courses": [{"id": c.id, "code": c.code, "title": c.title} for c in courses],
        "departments": [{"id": d.id, "code": d.code, "name": d.name} for d in departments],
        "roles": ["STUDENT", "FACULTY", "ADMIN"],
        "users": [{"id": u.id, "full_name": u.full_name, "email": u.email, "role": u.role} for u in users],
    }
