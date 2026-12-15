import json
import os
import uuid
from datetime import datetime
from typing import List, Optional

import aiofiles
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user
from app.config import settings
from app.database.connection import get_db
from app.models.notice import Notice
from app.models.summary import DocumentSummary
from app.models.user import User
from app.routes.notices import _student_matches_notice, archive_expired_notices
from app.schemas.summary import (
    DocumentSummaryOut,
    SummaryNoticeRequest,
    SummaryRegenerateRequest,
    SummaryTextRequest,
    _normalize_length,
)
from app.services.notice_parser import extract_notice_details, extract_text_from_document_bytes

router = APIRouter(prefix="/summaries", tags=["AI Document & Notice Summaries"])


def _serialize_doc_summary(doc: DocumentSummary) -> dict:
    key_points: List[str] = []
    if doc.key_points_json:
        try:
            parsed = json.loads(doc.key_points_json)
            if isinstance(parsed, list):
                key_points = [str(x) for x in parsed]
        except Exception:
            key_points = []
    return {
        "id": doc.id,
        "user_id": doc.user_id,
        "source_type": doc.source_type,
        "notice_id": doc.notice_id,
        "title": doc.title,
        "original_text": doc.original_text,
        "file_name": doc.file_name,
        "file_url": doc.file_url,
        "length": doc.length,
        "summary_text": doc.summary_text,
        "key_points": key_points,
        "important_dates": doc.important_dates,
        "deadline": doc.deadline,
        "event_name": doc.event_name,
        "venue": doc.venue,
        "eligibility": doc.eligibility,
        "required_action": doc.required_action,
        "created_at": doc.created_at,
        "updated_at": doc.updated_at,
    }


def _create_and_save_summary(
    db: Session,
    user: User,
    source_type: str,
    title: str,
    text: str,
    length: str,
    notice_id: Optional[int] = None,
    file_name: Optional[str] = None,
    file_url: Optional[str] = None,
) -> DocumentSummary:
    parsed = extract_notice_details(text, title_hint=title, length=length)
    doc = DocumentSummary(
        user_id=user.id,
        source_type=source_type,
        notice_id=notice_id,
        title=title or parsed["extracted_title"],
        original_text=text,
        file_name=file_name,
        file_url=file_url,
        length=length,
        summary_text=parsed["summary"],
        key_points_json=json.dumps(parsed.get("key_points", [])),
        important_dates=parsed.get("important_dates_str") or parsed.get("event_date"),
        deadline=parsed.get("deadline"),
        event_name=parsed.get("event_name"),
        venue=parsed.get("venue"),
        eligibility=parsed.get("eligibility"),
        required_action=parsed.get("required_action"),
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


@router.get("", response_model=List[DocumentSummaryOut])
def get_summary_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(DocumentSummary)
        .filter(DocumentSummary.user_id == current_user.id)
        .order_by(DocumentSummary.updated_at.desc())
        .all()
    )
    return [_serialize_doc_summary(r) for r in rows]


@router.get("/{summary_id}", response_model=DocumentSummaryOut)
def get_summary_detail(
    summary_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = (
        db.query(DocumentSummary)
        .filter(DocumentSummary.id == summary_id, DocumentSummary.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Summary record not found")
    return _serialize_doc_summary(doc)


@router.post("/notice/{notice_id}", response_model=DocumentSummaryOut, status_code=status.HTTP_201_CREATED)
def summarize_published_notice(
    notice_id: int,
    req: SummaryNoticeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    archive_expired_notices(db)
    notice = db.query(Notice).filter(Notice.id == notice_id, Notice.is_published == True).first()
    if not notice:
        raise HTTPException(status_code=404, detail="Notice not found")
    if current_user.role == "STUDENT" and notice.is_archived:
        raise HTTPException(status_code=404, detail="Notice has expired and is archived.")
    if current_user.role == "STUDENT" and not _student_matches_notice(notice, current_user):
        raise HTTPException(status_code=403, detail="You do not have access to this targeted notice.")

    doc = _create_and_save_summary(
        db=db,
        user=current_user,
        source_type="NOTICE",
        title=notice.title,
        text=notice.content,
        length=req.length,
        notice_id=notice.id,
        file_name=notice.attachment_name,
        file_url=notice.attachment_url,
    )
    return _serialize_doc_summary(doc)


@router.post("/text", response_model=DocumentSummaryOut, status_code=status.HTTP_201_CREATED)
def summarize_raw_text(
    req: SummaryTextRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = _create_and_save_summary(
        db=db,
        user=current_user,
        source_type="TEXT",
        title=(req.title or "").strip() or "Pasted Document Summary",
        text=req.text.strip(),
        length=req.length,
    )
    return _serialize_doc_summary(doc)


@router.post("/upload", response_model=DocumentSummaryOut, status_code=status.HTTP_201_CREATED)
async def summarize_uploaded_document(
    file: UploadFile = File(...),
    length: str = Form("medium"),
    title: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        norm_length = _normalize_length(length)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    raw_bytes = await file.read()
    orig_name = os.path.basename(file.filename or "document.txt")
    try:
        extracted_text = extract_text_from_document_bytes(orig_name, raw_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    ext = os.path.splitext(orig_name)[1].lower()
    sum_dir = os.path.join(settings.UPLOAD_DIR, "summaries")
    os.makedirs(sum_dir, exist_ok=True)
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(sum_dir, safe_filename)

    async with aiofiles.open(file_path, "wb") as out:
        await out.write(raw_bytes)

    doc_title = (title or "").strip() or os.path.splitext(orig_name)[0]
    source_type = "PDF" if ext == ".pdf" else "TEXT"

    doc = _create_and_save_summary(
        db=db,
        user=current_user,
        source_type=source_type,
        title=doc_title,
        text=extracted_text,
        length=norm_length,
        file_name=orig_name,
        file_url=f"/uploads/summaries/{safe_filename}",
    )
    return _serialize_doc_summary(doc)


@router.post("/{summary_id}/regenerate", response_model=DocumentSummaryOut)
def regenerate_summary(
    summary_id: int,
    req: SummaryRegenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = (
        db.query(DocumentSummary)
        .filter(DocumentSummary.id == summary_id, DocumentSummary.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Summary record not found")

    parsed = extract_notice_details(doc.original_text, title_hint=doc.title, length=req.length)
    doc.length = req.length
    doc.summary_text = parsed["summary"]
    doc.key_points_json = json.dumps(parsed.get("key_points", []))
    doc.important_dates = parsed.get("important_dates_str") or parsed.get("event_date")
    doc.deadline = parsed.get("deadline")
    doc.event_name = parsed.get("event_name")
    doc.venue = parsed.get("venue")
    doc.eligibility = parsed.get("eligibility")
    doc.required_action = parsed.get("required_action")
    doc.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(doc)
    return _serialize_doc_summary(doc)


@router.delete("/{summary_id}")
def delete_summary(
    summary_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = (
        db.query(DocumentSummary)
        .filter(DocumentSummary.id == summary_id, DocumentSummary.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Summary record not found")

    db.delete(doc)
    db.commit()
    return {"message": "Summary deleted from history."}
