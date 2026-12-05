import json
import os
import uuid
from datetime import datetime
from typing import List, Optional

import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.auth.deps import get_current_user, get_optional_current_user, require_role
from app.config import settings
from app.database.connection import get_db
from app.models.event import Event, EventRegistration
from app.models.notice import Notice, NoticeSummary
from app.models.notification import Notification
from app.models.user import Department, User
from app.schemas.event import EventCreate, EventOut, EventRegistrationOut, EventUpdate
from app.services.notice_parser import extract_notice_details

router = APIRouter(prefix="/events", tags=["Campus Events"])

ALLOWED_EVENT_FILE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".pdf", ".txt", ".doc", ".docx"}
MAX_EVENT_FILE_BYTES = 5 * 1024 * 1024  # 5 MB


def _to_naive_local(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is not None:
        return dt.astimezone().replace(tzinfo=None)
    return dt


def compute_event_status(event: Event, now: Optional[datetime] = None) -> str:
    if (event.status or "").upper() == "CANCELLED":
        return "CANCELLED"
    ref = now or datetime.now()
    if ref < event.start_datetime:
        return "UPCOMING"
    if event.start_datetime <= ref <= event.end_datetime:
        return "ONGOING"
    return "COMPLETED"


def sync_event_statuses(db: Session) -> None:
    """Automatically update non-cancelled event statuses based on current date/time."""
    now = datetime.now()
    events = db.query(Event).filter(Event.status != "CANCELLED").all()
    changed = False
    for ev in events:
        new_status = compute_event_status(ev, now)
        if ev.status != new_status:
            ev.status = new_status
            changed = True
    if changed:
        db.commit()


def _serialize_event(event: Event, current_user: Optional[User] = None) -> dict:
    now = datetime.now()
    status_val = compute_event_status(event, now)
    active_regs = [r for r in (event.registrations or []) if r.status == "REGISTERED"]
    registered_count = len(active_regs)
    seats_available = max(0, event.capacity - registered_count)
    is_full = seats_available == 0

    my_reg = None
    if current_user:
        for r in event.registrations or []:
            if r.user_id == current_user.id:
                my_reg = r
                break

    is_registered = bool(my_reg and my_reg.status == "REGISTERED")
    deadline_passed = bool(event.registration_deadline and now > event.registration_deadline)
    can_register = (
        status_val in ("UPCOMING", "ONGOING")
        and not is_full
        and not deadline_passed
        and not is_registered
    )
    can_cancel = is_registered and status_val == "UPCOMING"

    return {
        "id": event.id,
        "title": event.title,
        "description": event.description,
        "category": event.category,
        "start_datetime": event.start_datetime,
        "end_datetime": event.end_datetime,
        "venue": event.venue,
        "organizer": event.organizer,
        "department_id": event.department_id,
        "department_name": event.department.name if event.department else "All Departments",
        "capacity": event.capacity,
        "registered_count": registered_count,
        "seats_available": seats_available,
        "is_full": is_full,
        "registration_deadline": event.registration_deadline,
        "image_url": event.image_url,
        "attachment_url": event.attachment_url,
        "attachment_name": event.attachment_name,
        "status": status_val,
        "notice_id": event.notice_id,
        "created_by_id": event.created_by_id,
        "is_registered": is_registered,
        "my_registration_status": my_reg.status if my_reg else None,
        "reminder_enabled": bool(my_reg.reminder_enabled) if my_reg and is_registered else False,
        "can_register": can_register,
        "can_cancel": can_cancel,
        "created_at": event.created_at,
    }


@router.post("/upload")
async def upload_event_file(
    file: UploadFile = File(...),
    current_user: User = Depends(require_role(["ADMIN", "FACULTY"])),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EVENT_FILE_EXTS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Allowed: JPG, JPEG, PNG, WEBP, GIF, PDF, TXT, DOC, DOCX.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > MAX_EVENT_FILE_BYTES:
        raise HTTPException(status_code=400, detail="File exceeds 5 MB limit.")
    if ext == ".pdf" and not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file header.")

    events_dir = os.path.join(settings.UPLOAD_DIR, "events")
    os.makedirs(events_dir, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(events_dir, safe_name)

    async with aiofiles.open(file_path, "wb") as out:
        await out.write(content)

    return {
        "file_url": f"/uploads/events/{safe_name}",
        "file_name": os.path.basename(file.filename or safe_name),
    }


@router.get("", response_model=List[EventOut])
def list_events(
    search: Optional[str] = None,
    category: Optional[str] = None,
    status_filter: Optional[str] = None,
    registered_only: bool = False,
    department_id: Optional[int] = None,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    sync_event_statuses(db)

    query = db.query(Event).options(joinedload(Event.registrations), joinedload(Event.department))

    if category and category.upper() != "ALL":
        query = query.filter(Event.category.ilike(category.strip()))

    if status_filter and status_filter.upper() != "ALL":
        query = query.filter(Event.status == status_filter.upper())

    if department_id:
        query = query.filter(Event.department_id == department_id)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            (Event.title.ilike(term))
            | (Event.description.ilike(term))
            | (Event.venue.ilike(term))
            | (Event.organizer.ilike(term))
            | (Event.category.ilike(term))
        )

    events = query.order_by(Event.start_datetime.asc()).all()
    serialized = []
    for ev in events:
        item = _serialize_event(ev, current_user)
        if registered_only and not item["is_registered"]:
            continue
        serialized.append(item)

    return serialized


@router.get("/{event_id}", response_model=EventOut)
def get_event(
    event_id: int,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    sync_event_statuses(db)
    ev = (
        db.query(Event)
        .options(joinedload(Event.registrations), joinedload(Event.department))
        .filter(Event.id == event_id)
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")
    return _serialize_event(ev, current_user)


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(
    req: EventCreate,
    current_user: User = Depends(require_role(["ADMIN", "FACULTY"])),
    db: Session = Depends(get_db),
):
    if req.department_id is not None:
        dept = db.query(Department).filter(Department.id == req.department_id).first()
        if not dept:
            raise HTTPException(status_code=404, detail="Department not found")

    start_dt = _to_naive_local(req.start_datetime)
    end_dt = _to_naive_local(req.end_datetime)
    deadline_dt = _to_naive_local(req.registration_deadline)

    if end_dt <= start_dt:
        raise HTTPException(status_code=400, detail="Event end time must be after start time.")

    ev = Event(
        title=req.title.strip(),
        description=req.description.strip(),
        category=req.category,
        start_datetime=start_dt,
        end_datetime=end_dt,
        venue=req.venue.strip(),
        organizer=req.organizer.strip(),
        department_id=req.department_id,
        capacity=req.capacity,
        registration_deadline=deadline_dt,
        image_url=req.image_url,
        attachment_url=req.attachment_url,
        attachment_name=req.attachment_name,
        created_by_id=current_user.id,
    )
    ev.status = compute_event_status(ev)
    db.add(ev)
    db.commit()
    db.refresh(ev)

    if req.publish_notice:
        notice_content = (
            f"{ev.description}\n"
            f"Date: {ev.start_datetime.strftime('%d %B %Y')}.\n"
            f"Time: {ev.start_datetime.strftime('%I:%M %p')} - {ev.end_datetime.strftime('%I:%M %p')}.\n"
            f"Venue: {ev.venue}.\n"
            f"Organizer: {ev.organizer}.\n"
            + (
                f"Registration Deadline: {ev.registration_deadline.strftime('%d %B %Y %I:%M %p')}.\n"
                if ev.registration_deadline
                else ""
            )
            + f"Action Required: Register through the Campus Events module ({ev.capacity} total seats)."
        )
        notice = Notice(
            title=f"Event Announcement: {ev.title}",
            content=notice_content,
            category="Events",
            publisher_id=current_user.id,
            department_id=ev.department_id,
            target_audience="All Students" if not ev.department_id else "Department Students",
            target_group="ALL",
            priority="IMPORTANT" if ev.category in ("Hackathons", "Placement activities") else "NORMAL",
            attachment_url=ev.attachment_url,
            attachment_name=ev.attachment_name,
            expiry_date=ev.end_datetime,
            event_id=ev.id,
            is_published=True,
        )
        db.add(notice)
        db.commit()
        db.refresh(notice)

        parsed = extract_notice_details(notice.content, title_hint=notice.title)
        db.add(
            NoticeSummary(
                notice_id=notice.id,
                extracted_title=parsed["extracted_title"],
                summary=parsed["summary"],
                event_date=parsed["event_date"],
                event_time=parsed["event_time"],
                venue=parsed["venue"],
                deadline=parsed["deadline"],
                target_audience=parsed["target_audience"],
                required_action=parsed["required_action"],
                eligibility=parsed.get("eligibility"),
                key_points_json=json.dumps(parsed.get("key_points", [])),
                raw_extracted_text=notice.content,
            )
        )
        ev.notice_id = notice.id
        db.commit()

    # Notify active students
    students = db.query(User).filter(User.role == "STUDENT", User.is_active == True).limit(50).all()
    for st in students:
        db.add(
            Notification(
                user_id=st.id,
                title=f"New Event: {ev.title[:50]}",
                message=f"{ev.category} on {ev.start_datetime.strftime('%d %b %Y, %I:%M %p')} at {ev.venue}.",
                notification_type="NOTICE",
                link_url="/student/events",
            )
        )
    db.commit()
    db.refresh(ev)
    return _serialize_event(ev, current_user)


@router.put("/{event_id}", response_model=EventOut)
def update_event(
    event_id: int,
    req: EventUpdate,
    current_user: User = Depends(require_role(["ADMIN", "FACULTY"])),
    db: Session = Depends(get_db),
):
    ev = (
        db.query(Event)
        .options(joinedload(Event.registrations), joinedload(Event.department))
        .filter(Event.id == event_id)
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    if current_user.role == "FACULTY" and ev.created_by_id != current_user.id:
        raise HTTPException(status_code=403, detail="Faculty can only update events they created.")

    data = req.model_dump(exclude_unset=True)
    for k in ("start_datetime", "end_datetime", "registration_deadline"):
        if k in data and data[k] is not None:
            data[k] = _to_naive_local(data[k])

    for field, val in data.items():
        if isinstance(val, str):
            val = val.strip()
        setattr(ev, field, val)

    if ev.end_datetime <= ev.start_datetime:
        raise HTTPException(status_code=400, detail="Event end time must be after start time.")

    active_count = sum(1 for r in ev.registrations if r.status == "REGISTERED")
    if ev.capacity < active_count:
        raise HTTPException(
            status_code=400,
            detail=f"Capacity cannot be lower than current registrations ({active_count}).",
        )

    ev.status = compute_event_status(ev)
    db.commit()
    db.refresh(ev)
    return _serialize_event(ev, current_user)


@router.put("/{event_id}/cancel", response_model=EventOut)
def cancel_event(
    event_id: int,
    current_user: User = Depends(require_role(["ADMIN", "FACULTY"])),
    db: Session = Depends(get_db),
):
    ev = (
        db.query(Event)
        .options(joinedload(Event.registrations), joinedload(Event.department))
        .filter(Event.id == event_id)
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    if current_user.role == "FACULTY" and ev.created_by_id != current_user.id:
        raise HTTPException(status_code=403, detail="Faculty can only cancel events they created.")

    ev.status = "CANCELLED"
    for reg in ev.registrations:
        if reg.status == "REGISTERED":
            db.add(
                Notification(
                    user_id=reg.user_id,
                    title=f"Event Cancelled: {ev.title[:50]}",
                    message=f"The event scheduled at {ev.venue} on {ev.start_datetime.strftime('%d %b %Y')} has been cancelled.",
                    notification_type="NOTICE",
                    link_url="/student/events",
                )
            )
    db.commit()
    db.refresh(ev)
    return _serialize_event(ev, current_user)


@router.post("/{event_id}/register", response_model=EventRegistrationOut)
def register_for_event(
    event_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sync_event_statuses(db)
    ev = db.query(Event).options(joinedload(Event.registrations)).filter(Event.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    current_status = compute_event_status(ev)
    if current_status == "CANCELLED":
        raise HTTPException(status_code=400, detail="Registration is closed because this event was cancelled.")
    if current_status == "COMPLETED":
        raise HTTPException(status_code=400, detail="Cannot register for a completed event.")

    if ev.registration_deadline and datetime.now() > ev.registration_deadline:
        raise HTTPException(status_code=400, detail="The registration deadline for this event has passed.")

    existing = (
        db.query(EventRegistration)
        .filter(EventRegistration.event_id == event_id, EventRegistration.user_id == current_user.id)
        .first()
    )
    if existing and existing.status == "REGISTERED":
        raise HTTPException(status_code=400, detail="You are already registered for this event.")

    active_count = (
        db.query(EventRegistration)
        .filter(EventRegistration.event_id == event_id, EventRegistration.status == "REGISTERED")
        .count()
    )
    if active_count >= ev.capacity:
        raise HTTPException(status_code=400, detail="Event has reached full capacity. No seats available.")

    if existing:
        existing.status = "REGISTERED"
        existing.cancelled_at = None
        existing.registered_at = datetime.utcnow()
        reg = existing
    else:
        reg = EventRegistration(
            event_id=event_id,
            user_id=current_user.id,
            status="REGISTERED",
            reminder_enabled=True,
        )
        db.add(reg)

    db.add(
        Notification(
            user_id=current_user.id,
            title=f"Event Registered: {ev.title[:48]}",
            message=f"Seat confirmed for {ev.start_datetime.strftime('%d %b %Y, %I:%M %p')} at {ev.venue}.",
            notification_type="NOTICE",
            link_url="/student/events",
        )
    )
    db.commit()
    db.refresh(reg)
    return reg


@router.delete("/{event_id}/register")
def cancel_event_registration(
    event_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sync_event_statuses(db)
    ev = db.query(Event).filter(Event.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    if compute_event_status(ev) in ("COMPLETED", "ONGOING"):
        raise HTTPException(status_code=400, detail="Cancellation is only permitted before the event starts.")

    reg = (
        db.query(EventRegistration)
        .filter(
            EventRegistration.event_id == event_id,
            EventRegistration.user_id == current_user.id,
            EventRegistration.status == "REGISTERED",
        )
        .first()
    )
    if not reg:
        raise HTTPException(status_code=404, detail="You do not have an active registration for this event.")

    reg.status = "CANCELLED"
    reg.cancelled_at = datetime.utcnow()
    db.commit()
    return {"message": f"Registration cancelled for {ev.title}."}


@router.post("/{event_id}/reminder")
def toggle_event_reminder(
    event_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ev = db.query(Event).filter(Event.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    reg = (
        db.query(EventRegistration)
        .filter(
            EventRegistration.event_id == event_id,
            EventRegistration.user_id == current_user.id,
            EventRegistration.status == "REGISTERED",
        )
        .first()
    )
    if not reg:
        raise HTTPException(status_code=400, detail="Register for this event first to enable reminders.")

    reg.reminder_enabled = not bool(reg.reminder_enabled)
    if reg.reminder_enabled:
        db.add(
            Notification(
                user_id=current_user.id,
                title=f"Reminder Set: {ev.title[:50]}",
                message=f"Starts {ev.start_datetime.strftime('%d %b %Y at %I:%M %p')} in {ev.venue}.",
                notification_type="DEADLINE",
                link_url="/student/events",
            )
        )
    db.commit()
    return {
        "event_id": event_id,
        "reminder_enabled": reg.reminder_enabled,
        "message": "Event reminder enabled." if reg.reminder_enabled else "Event reminder disabled.",
    }
