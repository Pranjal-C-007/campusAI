from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.notice import Notice, NoticeSummary
from app.models.notification import Notification
from app.models.user import User
from app.schemas.notice import NoticeCreate, NoticeOut, SummarizeTextInput, NoticeSummaryOut
from app.auth.deps import get_current_user, require_role
from app.schemas.notification import NotificationCreate
from app.services import notification_service
from app.services.notice_parser import extract_notice_details

router = APIRouter(prefix="/notices", tags=["Notices & AI Summarizer"])


@router.get("", response_model=List[NoticeOut])
def get_notices(
    search: Optional[str] = None,
    priority: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Notice).filter(Notice.is_published == True)
    if priority and priority.upper() != "ALL":
        query = query.filter(Notice.priority == priority.upper())
    if search:
        query = query.filter(
            (Notice.title.ilike(f"%{search}%")) |
            (Notice.content.ilike(f"%{search}%"))
        )
    return query.order_by(Notice.created_at.desc()).all()


@router.get("/{notice_id}", response_model=NoticeOut)
def get_notice(notice_id: int, db: Session = Depends(get_db)):
    notice = db.query(Notice).filter(Notice.id == notice_id).first()
    if not notice:
        raise HTTPException(status_code=404, detail="Notice not found")
    return notice


@router.post("", response_model=NoticeOut)
async def create_notice(
    req: NoticeCreate,
    current_user: User = Depends(require_role(["FACULTY", "ADMIN"])),
    db: Session = Depends(get_db)
):
    notice = Notice(
        title=req.title,
        content=req.content,
        publisher_id=current_user.id,
        department_id=req.department_id or current_user.department_id,
        target_audience=req.target_audience or "ALL",
        priority=req.priority or "NORMAL",
        attachment_url=req.attachment_url,
        is_published=True
    )
    db.add(notice)
    db.commit()
    db.refresh(notice)

    # Automated AI Summarization & Information Extraction
    if req.auto_summarize:
        parsed = extract_notice_details(req.content, title_hint=req.title)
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
            raw_extracted_text=parsed["raw_extracted_text"]
        )
        db.add(summary)

        db.commit()
        db.refresh(notice)

        # Notify campus users about important notices via realtime notification service
        if notice.priority in ["IMPORTANT", "URGENT"]:
            notif_req = NotificationCreate(
                title=f"New Notice: {notice.title[:80]}",
                message=parsed["summary"][:200],
                notification_type="NOTICE",
                priority=notice.priority,
                target_type="DEPARTMENT" if req.department_id else "ALL",
                target_id=req.department_id,
                link_url="/student/notices",
            )
            await notification_service.create_and_dispatch_notifications(db, notif_req, sender=current_user)
            db.refresh(notice)

    return notice


@router.post("/summarize-text")
def test_summarize(req: SummarizeTextInput):
    """Direct test endpoint for AI text summarization pipeline."""
    extracted = extract_notice_details(req.text, title_hint=req.title_hint)
    return {
        "status": "success",
        "result": extracted
    }
