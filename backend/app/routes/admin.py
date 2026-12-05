from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.user import User, StudentProfile, FacultyProfile
from app.models.room import Room
from app.models.notice import Notice
from app.models.lost_found import LostItem, FoundItem, LostFoundMatch
from app.models.bus import BusRoute
from app.models.study_spot import StudySpot
from app.schemas.analytics import AdminStatsOut
from app.schemas.user import UserOut
from app.auth.deps import require_role
from app.routes.rooms import calculate_room_status

router = APIRouter(prefix="/admin", tags=["Admin Portal & Analytics"])


@router.get("/stats", response_model=AdminStatsOut)
def get_admin_dashboard_stats(
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db)
):
    total_students = db.query(User).filter(User.role == "STUDENT").count()
    total_faculty = db.query(User).filter(User.role == "FACULTY").count()
    active_users = db.query(User).filter(User.is_active == True).count()

    lost_reports = db.query(LostItem).count()
    found_reports = db.query(FoundItem).count()
    resolved_matches = db.query(LostFoundMatch).filter(LostFoundMatch.status == "CONFIRMED").count()

    total_notices = db.query(Notice).count()
    total_study_spots = db.query(StudySpot).count()
    total_bus_routes = db.query(BusRoute).count()

    # Room calculations
    all_rooms = db.query(Room).filter(Room.is_active == True).all()
    room_status_counts = {"AVAILABLE": 0, "OCCUPIED": 0, "RESERVED": 0}
    for r in all_rooms:
        st = calculate_room_status(r, db)["status"]
        room_status_counts[st] = room_status_counts.get(st, 0) + 1

    # Category counts for Lost items
    categories = ["Electronics", "ID Card/Wallet", "Books", "Clothing", "Keys", "Accessories", "Others"]
    category_counts = {}
    for cat in categories:
        cnt = db.query(LostItem).filter(LostItem.category.ilike(f"%{cat}%")).count()
        category_counts[cat] = cnt

    # Recent activities
    recent_lost = db.query(LostItem).order_by(LostItem.created_at.desc()).limit(3).all()
    recent_notices = db.query(Notice).order_by(Notice.created_at.desc()).limit(3).all()

    activities = []
    for l in recent_lost:
        activities.append({
            "type": "LOST_ITEM",
            "title": f"Lost item reported: '{l.title}'",
            "time": l.created_at.strftime("%I:%M %p, %d %b"),
            "badge": "warning"
        })
    for n in recent_notices:
        activities.append({
            "type": "NOTICE",
            "title": f"Notice published: '{n.title}'",
            "time": n.created_at.strftime("%I:%M %p, %d %b"),
            "badge": "info"
        })

    return {
        "total_students": total_students,
        "total_faculty": total_faculty,
        "active_users": active_users,
        "lost_reports": lost_reports,
        "found_reports": found_reports,
        "resolved_matches": resolved_matches,
        "total_notices": total_notices,
        "available_rooms": room_status_counts["AVAILABLE"],
        "total_study_spots": total_study_spots,
        "total_bus_routes": total_bus_routes,
        "rooms_by_status": room_status_counts,
        "items_by_category": category_counts,
        "recent_activity": activities
    }


@router.get("/users", response_model=List[UserOut])
def get_all_users(
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db)
):
    return db.query(User).order_by(User.id.asc()).all()


@router.put("/users/{user_id}/toggle-status")
def toggle_user_active(
    user_id: int,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db)
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own admin account")

    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    target.is_active = not target.is_active
    db.commit()
    return {"message": f"User status changed to {'Active' if target.is_active else 'Deactivated'}"}


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db)
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own admin account")

    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    db.delete(target)
    db.commit()
    return {"message": "User deleted successfully"}
