import json
import os
import uuid
from datetime import datetime
from typing import List, Optional

import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.auth.deps import get_current_user, get_optional_current_user, require_role
from app.config import settings
from app.database.connection import get_db
from app.models.notice import Notice, NoticeSummary, NoticeUserState
from app.models.notification import Notification
from app.models.user import Department, StudentProfile, User
from app.schemas.notice import (
    NoticeBookmarkUpdate,
    NoticeCreate,
    NoticeOut,
    NoticeReadStateUpdate,
    NoticeUpdate,
    SummarizeTextInput,
)
from app.services.notice_parser import extract_notice_details

router = APIRouter(prefix="/notices", tags=["Notices & AI Summarizer"])

ALLOWED_ATTACHMENT_EXTS = {".pdf", ".txt", ".png", ".jpg", ".jpeg", ".doc", ".docx"}
MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024  # 5 MB


def archive_expired_notices(db: Session) -> None:
    """Automatically archive notices whose expiry_date has passed without deleting records."""
    now = datetime.utcnow()
    expired = (
        db.query(Notice)
        .filter(
            Notice.expiry_date.isnot(None),
            Notice.expiry_date < now,
            Notice.is_archived == False,
        )
        .all()
    )
    if expired:
        for n in expired:
            n.is_archived = True
        db.commit()


def _student_matches_notice(notice: Notice, user: User) -> bool:
    """Checks whether a student falls within notice department and target group."""
    if user.role in ("ADMIN", "FACULTY"):
        return True

    # Department targeting check
    if notice.department_id is not None and user.department_id is not None:
        if notice.department_id != user.department_id:
            return False

    group = (notice.target_group or "ALL").upper()
    if group in ("ALL", "STUDENTS", ""):
        return True
    if group == "FACULTY":
        return False

    sp: Optional[StudentProfile] = user.student_profile
    sem = sp.semester if sp and sp.semester else 1
    if group == "FIRST_YEAR":
        return sem in (1, 2)
    if group == "SECOND_YEAR":
        return sem in (3, 4)
    if group == "THIRD_YEAR":
        return sem in (5, 6)
    if group == "FINAL_YEAR":
        return sem in (7, 8)
    if group == "THIRD_FINAL_YEAR":
        return sem >= 5

    return True


def _serialize_summary(summary: Optional[NoticeSummary]) -> Optional[dict]:
    if not summary:
        return None
    key_points: List[str] = []
    if summary.key_points_json:
        try:
            parsed = json.loads(summary.key_points_json)
            if isinstance(parsed, list):
                key_points = [str(x) for x in parsed]
        except Exception:
            key_points = []
    return {
        "id": summary.id,
        "extracted_title": summary.extracted_title,
        "summary": summary.summary,
        "event_date": summary.event_date,
        "event_time": summary.event_time,
        "venue": summary.venue,
        "deadline": summary.deadline,
        "target_audience": summary.target_audience,
        "required_action": summary.required_action,
        "eligibility": summary.eligibility,
        "key_points": key_points,
    }


def _serialize_notice(notice: Notice, state: Optional[NoticeUserState] = None) -> dict:
    now = datetime.utcnow()
    is_expired = bool(notice.expiry_date and notice.expiry_date < now)
    return {
        "id": notice.id,
        "title": notice.title,
        "content": notice.content,
        "category": notice.category or "General",
        "target_audience": notice.target_audience or "ALL",
        "target_group": notice.target_group or "ALL",
        "priority": notice.priority or "NORMAL",
        "attachment_url": notice.attachment_url,
        "attachment_name": notice.attachment_name,
        "department_id": notice.department_id,
        "department_name": notice.department.name if notice.department else "All Departments",
        "publisher_id": notice.publisher_id,
        "publisher_name": notice.publisher.full_name if notice.publisher else "Campus Administration",
        "expiry_date": notice.expiry_date,
        "is_published": notice.is_published,
        "is_archived": bool(notice.is_archived),
        "is_expired": is_expired,
        "is_read": bool(state.is_read) if state else False,
        "is_bookmarked": bool(state.is_bookmarked) if state else False,
        "event_id": notice.event_id,
        "created_at": notice.created_at,
        "updated_at": notice.updated_at,
        "summary": _serialize_summary(notice.summary),
    }


def _notify_targeted_users(db: Session, notice: Notice, summary_text: str):
    if notice.priority not in ("IMPORTANT", "URGENT") and notice.category != "Urgent":
        return

    users_query = db.query(User).options(joinedload(User.student_profile)).filter(User.is_active == True)
    if notice.department_id is not None:
        users_query = users_query.filter(User.department_id == notice.department_id)

    for u in users_query.limit(100).all():
        if u.role == "STUDENT" and not _student_matches_notice(notice, u):
            continue
        if notice.target_group == "FACULTY" and u.role not in ("FACULTY", "ADMIN"):
            continue
        db.add(
            Notification(
                user_id=u.id,
                title=f"{'URGENT: ' if notice.priority == 'URGENT' else 'Notice: '}{notice.title[:55]}",
                message=summary_text[:130],
                notification_type="NOTICE",
                link_url=f"/student/notices/{notice.id}",
            )
        )


@router.post("/upload-attachment")
async def upload_notice_attachment(
    file: UploadFile = File(...),
    current_user: User = Depends(require_role(["FACULTY", "ADMIN"])),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_ATTACHMENT_EXTS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported attachment format. Allowed: PDF, TXT, DOC, DOCX, PNG, JPG, JPEG.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > MAX_ATTACHMENT_BYTES:
        raise HTTPException(status_code=400, detail="Attachment exceeds 5 MB limit.")

    if ext == ".pdf" and not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file header.")

    notice_dir = os.path.join(settings.UPLOAD_DIR, "notices")
    os.makedirs(notice_dir, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(notice_dir, safe_name)

    async with aiofiles.open(file_path, "wb") as f:
        await f.write(content)

    return {
        "attachment_url": f"/uploads/notices/{safe_name}",
        "attachment_name": os.path.basename(file.filename or safe_name),
    }


@router.get("", response_model=List[NoticeOut])
def get_notices(
    search: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
    department_id: Optional[int] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    bookmarked_only: bool = False,
    unread_only: bool = False,
    include_archived: bool = False,
    archived_only: bool = False,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    archive_expired_notices(db)

    query = (
        db.query(Notice)
        .options(joinedload(Notice.summary), joinedload(Notice.department), joinedload(Notice.publisher))
        .filter(Notice.is_published == True)
    )

    is_privileged = bool(current_user and current_user.role in ("ADMIN", "FACULTY"))
    if archived_only and is_privileged:
        query = query.filter(Notice.is_archived == True)
    elif not (include_archived and is_privileged):
        query = query.filter(Notice.is_archived == False)

    if category and category.upper() != "ALL":
        query = query.filter(Notice.category.ilike(category.strip()))

    if priority and priority.upper() != "ALL":
        query = query.filter(Notice.priority == priority.upper())

    if department_id:
        query = query.filter(Notice.department_id == department_id)

    if date_from:
        try:
            dt_from = datetime.strptime(date_from.strip(), "%Y-%m-%d")
            query = query.filter(Notice.created_at >= dt_from)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date_from format. Use YYYY-MM-DD.")

    if date_to:
        try:
            dt_to = datetime.strptime(date_to.strip(), "%Y-%m-%d").replace(hour=23, minute=59, second=59)
            query = query.filter(Notice.created_at <= dt_to)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date_to format. Use YYYY-MM-DD.")

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            (Notice.title.ilike(term))
            | (Notice.content.ilike(term))
            | (Notice.category.ilike(term))
        )

    notices = query.order_by(Notice.created_at.desc()).all()

    state_map = {}
    if current_user:
        states = db.query(NoticeUserState).filter(NoticeUserState.user_id == current_user.id).all()
        state_map = {s.notice_id: s for s in states}

    results = []
    for n in notices:
        if current_user and current_user.role == "STUDENT" and not _student_matches_notice(n, current_user):
            continue
        st = state_map.get(n.id)
        if bookmarked_only and not (st and st.is_bookmarked):
            continue
        if unread_only and (st and st.is_read):
            continue
        results.append(_serialize_notice(n, st))

    return results


@router.get("/{notice_id}", response_model=NoticeOut)
def get_notice(
    notice_id: int,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    archive_expired_notices(db)

    notice = (
        db.query(Notice)
        .options(joinedload(Notice.summary), joinedload(Notice.department), joinedload(Notice.publisher))
        .filter(Notice.id == notice_id)
        .first()
    )
    if not notice:
        raise HTTPException(status_code=404, detail="Notice not found")

    if notice.is_archived and (not current_user or current_user.role not in ("ADMIN", "FACULTY")):
        raise HTTPException(status_code=404, detail="This notice has expired and been archived.")

    if current_user and current_user.role == "STUDENT" and not _student_matches_notice(notice, current_user):
        raise HTTPException(status_code=403, detail="This notice is targeted to a different department or student group.")

    state = None
    if current_user:
        state = (
            db.query(NoticeUserState)
            .filter(NoticeUserState.notice_id == notice.id, NoticeUserState.user_id == current_user.id)
            .first()
        )
    return _serialize_notice(notice, state)


@router.post("", response_model=NoticeOut, status_code=status.HTTP_201_CREATED)
def create_notice(
    req: NoticeCreate,
    current_user: User = Depends(require_role(["FACULTY", "ADMIN"])),
    db: Session = Depends(get_db),
):
    if req.department_id is not None:
        dept = db.query(Department).filter(Department.id == req.department_id).first()
        if not dept:
            raise HTTPException(status_code=404, detail="Selected department not found.")

    priority = req.priority or "NORMAL"
    if req.category == "Urgent" and priority == "NORMAL":
        priority = "URGENT"

    is_archived = bool(req.expiry_date and req.expiry_date < datetime.utcnow())

    notice = Notice(
        title=req.title.strip(),
        content=req.content.strip(),
        category=req.category or "General",
        publisher_id=current_user.id,
        department_id=req.department_id,
        target_audience=req.target_audience or "ALL",
        target_group=(req.target_group or "ALL").upper(),
        priority=priority,
        attachment_url=req.attachment_url,
        attachment_name=req.attachment_name,
        expiry_date=req.expiry_date,
        is_published=True,
        is_archived=is_archived,
    )
    db.add(notice)
    db.commit()
    db.refresh(notice)

    parsed = extract_notice_details(notice.content, title_hint=notice.title)
    if req.auto_summarize:
        summary = NoticeSummary(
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
            raw_extracted_text=parsed["raw_extracted_text"],
        )
        db.add(summary)

    _notify_targeted_users(db, notice, parsed["summary"])
    db.commit()
    db.refresh(notice)
    return _serialize_notice(notice)


@router.put("/{notice_id}", response_model=NoticeOut)
def update_notice(
    notice_id: int,
    req: NoticeUpdate,
    current_user: User = Depends(require_role(["FACULTY", "ADMIN"])),
    db: Session = Depends(get_db),
):
    notice = (
        db.query(Notice)
        .options(joinedload(Notice.summary), joinedload(Notice.department), joinedload(Notice.publisher))
        .filter(Notice.id == notice_id)
        .first()
    )
    if not notice:
        raise HTTPException(status_code=404, detail="Notice not found")

    if current_user.role == "FACULTY" and notice.publisher_id != current_user.id:
        raise HTTPException(status_code=403, detail="Faculty can only edit notices they created.")

    content_changed = False
    update_data = req.model_dump(exclude_unset=True)
    re_summarize = update_data.pop("re_summarize", True)

    if "department_id" in update_data and update_data["department_id"] is not None:
        dept = db.query(Department).filter(Department.id == update_data["department_id"]).first()
        if not dept:
            raise HTTPException(status_code=404, detail="Selected department not found.")

    for field, value in update_data.items():
        if field in ("title", "content") and value is not None:
            value = value.strip()
            content_changed = True
        if field == "target_group" and value is not None:
            value = value.upper()
        setattr(notice, field, value)

    if "expiry_date" in update_data and "is_archived" not in update_data:
        if notice.expiry_date and notice.expiry_date >= datetime.utcnow():
            notice.is_archived = False
        elif notice.expiry_date and notice.expiry_date < datetime.utcnow():
            notice.is_archived = True

    if content_changed and re_summarize:
        parsed = extract_notice_details(notice.content, title_hint=notice.title)
        if notice.summary:
            notice.summary.extracted_title = parsed["extracted_title"]
            notice.summary.summary = parsed["summary"]
            notice.summary.event_date = parsed["event_date"]
            notice.summary.event_time = parsed["event_time"]
            notice.summary.venue = parsed["venue"]
            notice.summary.deadline = parsed["deadline"]
            notice.summary.target_audience = parsed["target_audience"]
            notice.summary.required_action = parsed["required_action"]
            notice.summary.eligibility = parsed.get("eligibility")
            notice.summary.key_points_json = json.dumps(parsed.get("key_points", []))
            notice.summary.raw_extracted_text = parsed["raw_extracted_text"]
        else:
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
                    raw_extracted_text=parsed["raw_extracted_text"],
                )
            )

    db.commit()
    db.refresh(notice)
    return _serialize_notice(notice)


@router.delete("/{notice_id}")
def delete_notice(
    notice_id: int,
    current_user: User = Depends(require_role(["FACULTY", "ADMIN"])),
    db: Session = Depends(get_db),
):
    notice = db.query(Notice).filter(Notice.id == notice_id).first()
    if not notice:
        raise HTTPException(status_code=404, detail="Notice not found")

    if current_user.role == "FACULTY" and notice.publisher_id != current_user.id:
        raise HTTPException(status_code=403, detail="Faculty can only delete notices they created.")

    db.delete(notice)
    db.commit()
    return {"message": "Notice deleted successfully."}


@router.post("/{notice_id}/read")
def mark_notice_read(
    notice_id: int,
    req: NoticeReadStateUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notice = db.query(Notice).filter(Notice.id == notice_id).first()
    if not notice:
        raise HTTPException(status_code=404, detail="Notice not found")

    state = (
        db.query(NoticeUserState)
        .filter(NoticeUserState.notice_id == notice_id, NoticeUserState.user_id == current_user.id)
        .first()
    )
    if not state:
        state = NoticeUserState(notice_id=notice_id, user_id=current_user.id)
        db.add(state)

    state.is_read = req.is_read
    state.read_at = datetime.utcnow() if req.is_read else None
    db.commit()
    db.refresh(state)
    return {"notice_id": notice_id, "is_read": state.is_read, "is_bookmarked": state.is_bookmarked}


@router.post("/{notice_id}/bookmark")
def toggle_notice_bookmark(
    notice_id: int,
    req: Optional[NoticeBookmarkUpdate] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notice = db.query(Notice).filter(Notice.id == notice_id).first()
    if not notice:
        raise HTTPException(status_code=404, detail="Notice not found")

    state = (
        db.query(NoticeUserState)
        .filter(NoticeUserState.notice_id == notice_id, NoticeUserState.user_id == current_user.id)
        .first()
    )
    if not state:
        state = NoticeUserState(notice_id=notice_id, user_id=current_user.id, is_bookmarked=False)
        db.add(state)

    if req and req.is_bookmarked is not None:
        state.is_bookmarked = req.is_bookmarked
    else:
        state.is_bookmarked = not bool(state.is_bookmarked)

    db.commit()
    db.refresh(state)
    return {"notice_id": notice_id, "is_read": state.is_read, "is_bookmarked": state.is_bookmarked}


@router.post("/summarize-text")
def test_summarize(req: SummarizeTextInput):
    """Direct endpoint for AI text summarization pipeline."""
    extracted = extract_notice_details(
        req.text,
        title_hint=req.title_hint,
        length=req.length or "medium",
    )
    return {
        "status": "success",
        "result": extracted,
    }
