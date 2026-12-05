from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.lost_found import LostItem, FoundItem, LostFoundMatch
from app.models.notification import Notification
from app.models.user import User
from app.schemas.lost_found import (
    LostItemCreate, LostItemOut,
    FoundItemCreate, FoundItemOut,
    LostFoundMatchOut, MatchDetailOut
)
from app.auth.deps import get_current_user
from app.services.ai_matching import compute_match_score

router = APIRouter(prefix="/lost-found", tags=["Lost & Found"])


@router.get("/lost", response_model=List[LostItemOut])
def get_lost_items(
    category: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(LostItem)
    if category and category.lower() != "all":
        query = query.filter(LostItem.category.ilike(f"%{category}%"))
    if search:
        query = query.filter(
            (LostItem.title.ilike(f"%{search}%")) |
            (LostItem.description.ilike(f"%{search}%")) |
            (LostItem.location.ilike(f"%{search}%"))
        )
    return query.order_by(LostItem.created_at.desc()).all()


@router.post("/lost", response_model=LostItemOut)
def report_lost_item(
    req: LostItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    lost_item = LostItem(
        user_id=current_user.id,
        title=req.title,
        description=req.description,
        category=req.category,
        color=req.color,
        location=req.location,
        date_lost=req.date_lost,
        time_lost=req.time_lost,
        image_url=req.image_url or "https://images.unsplash.com/photo-1544816155-12df9643f363?w=300",
        status="OPEN"
    )
    db.add(lost_item)
    db.commit()
    db.refresh(lost_item)

    # Trigger AI matching against open found items
    found_items = db.query(FoundItem).filter(FoundItem.status == "OPEN").all()
    for found in found_items:
        score, reasons = compute_match_score(lost_item, found)
        if score >= 45.0:
            match = LostFoundMatch(
                lost_item_id=lost_item.id,
                found_item_id=found.id,
                match_score=score,
                match_reasons="; ".join(reasons),
                status="POTENTIAL"
            )
            db.add(match)
            # Create notification
            notif = Notification(
                user_id=current_user.id,
                title="Potential Lost & Found Match!",
                message=f"AI found a {int(score)}% match for your '{lost_item.title}' at {found.location}!",
                notification_type="LOST_FOUND_MATCH",
                link_url=f"/student/lost-found/{lost_item.id}"
            )
            db.add(notif)

    db.commit()
    db.refresh(lost_item)
    return lost_item


@router.get("/found", response_model=List[FoundItemOut])
def get_found_items(
    category: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(FoundItem)
    if category and category.lower() != "all":
        query = query.filter(FoundItem.category.ilike(f"%{category}%"))
    if search:
        query = query.filter(
            (FoundItem.title.ilike(f"%{search}%")) |
            (FoundItem.description.ilike(f"%{search}%")) |
            (FoundItem.location.ilike(f"%{search}%"))
        )
    return query.order_by(FoundItem.created_at.desc()).all()


@router.post("/found", response_model=FoundItemOut)
def report_found_item(
    req: FoundItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    found_item = FoundItem(
        user_id=current_user.id,
        title=req.title,
        description=req.description,
        category=req.category,
        color=req.color,
        location=req.location,
        date_found=req.date_found,
        time_found=req.time_found,
        image_url=req.image_url or "https://images.unsplash.com/photo-1544816155-12df9643f363?w=300",
        current_storage_location=req.current_storage_location or "Campus Security Desk",
        status="OPEN"
    )
    db.add(found_item)
    db.commit()
    db.refresh(found_item)

    # Trigger AI matching against open lost items
    open_lost_items = db.query(LostItem).filter(LostItem.status == "OPEN").all()
    for lost in open_lost_items:
        score, reasons = compute_match_score(lost, found_item)
        if score >= 45.0:
            match = LostFoundMatch(
                lost_item_id=lost.id,
                found_item_id=found_item.id,
                match_score=score,
                match_reasons="; ".join(reasons),
                status="POTENTIAL"
            )
            db.add(match)
            # Notify the student who lost the item
            notif = Notification(
                user_id=lost.user_id,
                title="Lost Item Found Match!",
                message=f"Someone turned in an item matching your '{lost.title}' with {int(score)}% confidence score.",
                notification_type="LOST_FOUND_MATCH",
                link_url=f"/student/lost-found/{lost.id}"
            )
            db.add(notif)

    db.commit()
    db.refresh(found_item)
    return found_item


@router.get("/matches", response_model=List[MatchDetailOut])
def get_all_matches(db: Session = Depends(get_db)):
    matches = db.query(LostFoundMatch).order_by(LostFoundMatch.match_score.desc()).all()
    result = []
    for m in matches:
        reasons_list = [r.strip() for r in m.match_reasons.split(";") if r.strip()]
        result.append({
            "match_id": m.id,
            "lost_item": m.lost_item,
            "found_item": m.found_item,
            "score": m.match_score,
            "reasons": reasons_list,
            "status": m.status
        })
    return result


@router.put("/matches/{match_id}/resolve")
def resolve_match(
    match_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    match = db.query(LostFoundMatch).filter(LostFoundMatch.id == match_id).first()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    match.status = "CONFIRMED"
    match.lost_item.status = "RESOLVED"
    match.found_item.status = "CLAIMED"
    db.commit()
    return {"message": "Match successfully confirmed and item marked as resolved!"}
