import random
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.maintenance import (
    MaintenanceAsset,
    MaintenanceComplaint,
    MaintenanceStatusHistory,
    MaintenanceLog
)
from app.models.user import User
from app.schemas.maintenance import (
    MaintenanceAssetCreate,
    MaintenanceAssetOut,
    MaintenanceAssetDetailOut,
    MaintenanceComplaintCreate,
    MaintenanceComplaintStatusUpdate,
    MaintenanceComplaintOut,
    MaintenanceComplaintDetailOut,
    MaintenanceLogCreate,
    MaintenanceLogOut,
    AISuggestRequest,
    AISuggestResponse,
    MaintenanceAnalyticsOut
)
from app.auth.deps import get_current_user
from app.services.maintenance_ai import (
    suggest_category_and_priority,
    compute_maintenance_analytics
)

router = APIRouter(prefix="/maintenance", tags=["Smart Maintenance"])


# ==========================================
# ASSET ENDPOINTS
# ==========================================

@router.get("/assets", response_model=List[MaintenanceAssetOut])
def get_assets(
    category: Optional[str] = None,
    building: Optional[str] = None,
    condition: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(MaintenanceAsset)
    if category and category.lower() != "all":
        query = query.filter(MaintenanceAsset.category.ilike(f"%{category}%"))
    if building and building.lower() != "all":
        query = query.filter(MaintenanceAsset.building.ilike(f"%{building}%"))
    if condition and condition.lower() != "all":
        query = query.filter(MaintenanceAsset.condition == condition.upper())
    if search:
        s = f"%{search}%"
        query = query.filter(
            (MaintenanceAsset.asset_id.ilike(s)) |
            (MaintenanceAsset.name.ilike(s)) |
            (MaintenanceAsset.room_number.ilike(s)) |
            (MaintenanceAsset.department.ilike(s))
        )
    return query.order_by(MaintenanceAsset.asset_id.asc()).all()


@router.get("/assets/{asset_id}", response_model=MaintenanceAssetDetailOut)
def get_asset_by_id(asset_id: str, db: Session = Depends(get_db)):
    asset = db.query(MaintenanceAsset).filter(MaintenanceAsset.asset_id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail=f"Asset with ID '{asset_id}' not found.")
    return asset


@router.post("/assets", response_model=MaintenanceAssetOut)
def register_asset(
    req: MaintenanceAssetCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check duplicate asset_id
    existing = db.query(MaintenanceAsset).filter(MaintenanceAsset.asset_id == req.asset_id).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Asset with ID '{req.asset_id}' already exists.")

    qr_payload = req.qr_data or f"campuspilot://asset/{req.asset_id}?name={req.name}&loc={req.building}-{req.room_number}"

    new_asset = MaintenanceAsset(
        asset_id=req.asset_id.strip().upper(),
        name=req.name.strip(),
        category=req.category.strip().upper(),
        building=req.building.strip(),
        room_number=req.room_number.strip(),
        department=req.department.strip(),
        condition=req.condition.strip().upper(),
        install_date=req.install_date or datetime.utcnow().strftime("%Y-%m-%d"),
        last_serviced_date=req.last_serviced_date or datetime.utcnow().strftime("%Y-%m-%d"),
        next_maintenance_date=req.next_maintenance_date,
        qr_data=qr_payload
    )
    db.add(new_asset)
    db.commit()
    db.refresh(new_asset)
    return new_asset


@router.post("/assets/{asset_id}/logs", response_model=MaintenanceLogOut)
def add_maintenance_log(
    asset_id: str,
    req: MaintenanceLogCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    asset = db.query(MaintenanceAsset).filter(MaintenanceAsset.asset_id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail=f"Asset '{asset_id}' not found.")

    log = MaintenanceLog(
        asset_id=asset.asset_id,
        service_type=req.service_type.upper(),
        technician=req.technician or current_user.full_name,
        findings=req.findings,
        actions_taken=req.actions_taken,
        condition_after=req.condition_after.upper(),
        serviced_at=datetime.utcnow(),
        next_scheduled_date=req.next_scheduled_date
    )
    db.add(log)

    # Update asset's current condition and last service date
    asset.condition = req.condition_after.upper()
    asset.last_serviced_date = datetime.utcnow().strftime("%Y-%m-%d")
    if req.next_scheduled_date:
        asset.next_maintenance_date = req.next_scheduled_date

    db.commit()
    db.refresh(log)
    return log


# ==========================================
# COMPLAINT ENDPOINTS
# ==========================================

@router.get("/complaints", response_model=List[MaintenanceComplaintOut])
def get_complaints(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    building: Optional[str] = None,
    asset_id: Optional[str] = None,
    my_only: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(MaintenanceComplaint)

    if my_only:
        query = query.filter(MaintenanceComplaint.user_id == current_user.id)
    if status and status.lower() != "all":
        query = query.filter(MaintenanceComplaint.status == status.upper())
    if priority and priority.lower() != "all":
        query = query.filter(MaintenanceComplaint.priority == priority.upper())
    if category and category.lower() != "all":
        query = query.filter(MaintenanceComplaint.category.ilike(f"%{category}%"))
    if asset_id:
        query = query.filter(MaintenanceComplaint.asset_id == asset_id)
    if building and building.lower() != "all":
        query = query.join(MaintenanceAsset).filter(MaintenanceAsset.building.ilike(f"%{building}%"))

    return query.order_by(MaintenanceComplaint.created_at.desc()).all()


@router.get("/complaints/{ticket_id}", response_model=MaintenanceComplaintDetailOut)
def get_complaint_by_ticket(ticket_id: str, db: Session = Depends(get_db)):
    complaint = db.query(MaintenanceComplaint).filter(MaintenanceComplaint.ticket_id == ticket_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail=f"Complaint ticket '{ticket_id}' not found.")
    return complaint


@router.post("/complaints", response_model=MaintenanceComplaintOut)
def report_complaint(
    req: MaintenanceComplaintCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify asset if provided
    if req.asset_id:
        asset = db.query(MaintenanceAsset).filter(MaintenanceAsset.asset_id == req.asset_id).first()
        if not asset:
            # Check if case insensitive match
            asset = db.query(MaintenanceAsset).filter(MaintenanceAsset.asset_id.ilike(req.asset_id)).first()
            if asset:
                req.asset_id = asset.asset_id

    # Generate unique Ticket ID: TKT-2026-XXXX
    year = datetime.utcnow().year
    random_suffix = random.randint(1000, 9999)
    ticket_id = f"TKT-{year}-{random_suffix}"
    while db.query(MaintenanceComplaint).filter(MaintenanceComplaint.ticket_id == ticket_id).first():
        random_suffix = random.randint(1000, 9999)
        ticket_id = f"TKT-{year}-{random_suffix}"

    complaint = MaintenanceComplaint(
        ticket_id=ticket_id,
        asset_id=req.asset_id,
        user_id=current_user.id,
        reporter_name=current_user.full_name,
        reporter_role=current_user.role,
        title=req.title.strip(),
        description=req.description.strip(),
        category=req.category.strip().upper(),
        priority=req.priority.strip().upper(),
        status="SUBMITTED",
        image_url=req.image_url
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    # Record initial audit entry
    initial_history = MaintenanceStatusHistory(
        complaint_id=complaint.id,
        previous_status="NONE",
        new_status="SUBMITTED",
        changed_by=current_user.full_name,
        note="Complaint ticket submitted by reporter."
    )
    db.add(initial_history)
    db.commit()

    return complaint


@router.patch("/complaints/{ticket_id}/status", response_model=MaintenanceComplaintDetailOut)
def update_complaint_status(
    ticket_id: str,
    req: MaintenanceComplaintStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    complaint = db.query(MaintenanceComplaint).filter(MaintenanceComplaint.ticket_id == ticket_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail=f"Complaint '{ticket_id}' not found.")

    old_status = complaint.status
    new_status = req.status.upper()

    complaint.status = new_status
    if req.assigned_to is not None:
        complaint.assigned_to = req.assigned_to
    if req.repair_notes is not None:
        complaint.repair_notes = req.repair_notes
    if req.resolution_details is not None:
        complaint.resolution_details = req.resolution_details
    if req.downtime_hours is not None:
        complaint.downtime_hours = req.downtime_hours
    if req.priority is not None:
        complaint.priority = req.priority.upper()

    if new_status in ["RESOLVED", "CLOSED"] and not complaint.resolved_at:
        complaint.resolved_at = datetime.utcnow()

    # Log in audit history
    status_change_note = req.repair_notes or req.resolution_details or f"Status changed from {old_status} to {new_status}"
    history_entry = MaintenanceStatusHistory(
        complaint_id=complaint.id,
        previous_status=old_status,
        new_status=new_status,
        changed_by=f"{current_user.full_name} ({current_user.role})",
        note=status_change_note
    )
    db.add(history_entry)

    db.commit()
    db.refresh(complaint)
    return complaint


# ==========================================
# AI AND ANALYTICS ENDPOINTS
# ==========================================

@router.post("/ai/suggest", response_model=AISuggestResponse)
def ai_suggest_category_priority(
    req: AISuggestRequest,
    db: Session = Depends(get_db)
):
    return suggest_category_and_priority(
        title=req.title,
        description=req.description,
        asset_id=req.asset_id,
        db=db
    )


@router.get("/analytics", response_model=MaintenanceAnalyticsOut)
def get_analytics(db: Session = Depends(get_db)):
    return compute_maintenance_analytics(db=db)
