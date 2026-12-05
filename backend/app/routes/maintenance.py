import json
import os
import uuid
from collections import Counter
from datetime import datetime, timedelta
from typing import Annotated, Any, Dict, List, Optional

import aiofiles
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.auth.deps import get_current_user, require_role
from app.config import settings
from app.database.connection import get_db
from app.models.maintenance import (
    CampusAsset,
    MaintenanceComplaint,
    MaintenanceHistory,
    PreventiveMaintenance,
)
from app.models.notification import Notification
from app.models.user import User
from app.schemas.maintenance import (
    AIAnalyzeRequest,
    AIAnalyzeResponse,
    CampusAssetCreate,
    CampusAssetDetailOut,
    CampusAssetOut,
    CampusAssetUpdate,
    ComplaintAssign,
    ComplaintCreate,
    ComplaintDetailOut,
    ComplaintOut,
    ComplaintStatusUpdate,
    MaintenanceDashboardOut,
    PreventiveMaintenanceCreate,
    PreventiveMaintenanceOut,
    UserBriefOut,
)
from app.services.maintenance_ai import analyze_complaint_with_ai, generate_ai_analytics

router = APIRouter(prefix="/maintenance", tags=["Smart Maintenance"])

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


def _parse_actions(raw: Optional[str]) -> List[str]:
    if not raw:
        return []
    try:
        parsed = json.loads(raw)
        if isinstance(parsed, list):
            return [str(item) for item in parsed]
    except Exception:
        pass
    return [line.strip() for line in raw.split("\n") if line.strip()]


def _serialize_asset(asset: CampusAsset) -> Dict[str, Any]:
    complaints = asset.complaints or []
    open_count = sum(1 for c in complaints if c.status in ("OPEN", "ASSIGNED", "IN_PROGRESS"))
    return {
        "id": asset.id,
        "asset_code": asset.asset_code,
        "name": asset.name,
        "category": asset.category,
        "department": asset.department,
        "location": asset.location,
        "condition": asset.condition,
        "status": asset.status,
        "qr_token": asset.qr_token,
        "serial_number": asset.serial_number,
        "manufacturer": asset.manufacturer,
        "purchase_date": asset.purchase_date,
        "last_serviced_at": asset.last_serviced_at,
        "next_maintenance_due": asset.next_maintenance_due,
        "notes": asset.notes,
        "complaint_count": len(complaints),
        "open_complaint_count": open_count,
        "created_at": asset.created_at,
        "updated_at": asset.updated_at,
    }


def _serialize_complaint(c: MaintenanceComplaint) -> Dict[str, Any]:
    return {
        "id": c.id,
        "ticket_code": c.ticket_code,
        "asset_id": c.asset_id,
        "asset": c.asset,
        "reported_by_id": c.reported_by_id,
        "reporter": c.reporter,
        "assigned_to_id": c.assigned_to_id,
        "assignee": c.assignee,
        "title": c.title,
        "description": c.description,
        "category": c.category,
        "priority": c.priority,
        "status": c.status,
        "location_snapshot": c.location_snapshot,
        "image_url": c.image_url,
        "ai_suggested_category": c.ai_suggested_category,
        "ai_recommended_priority": c.ai_recommended_priority,
        "ai_confidence": c.ai_confidence,
        "ai_suggested_actions": _parse_actions(c.ai_suggested_actions),
        "ai_repeated_issue": bool(c.ai_repeated_issue),
        "ai_repeat_count": c.ai_repeat_count or 0,
        "ai_analysis_summary": c.ai_analysis_summary,
        "resolution_notes": c.resolution_notes,
        "resolved_at": c.resolved_at,
        "created_at": c.created_at,
        "updated_at": c.updated_at,
    }


def _serialize_preventive(pm: PreventiveMaintenance) -> Dict[str, Any]:
    return {
        "id": pm.id,
        "asset_id": pm.asset_id,
        "asset_name": pm.asset.name if pm.asset else None,
        "asset_code": pm.asset.asset_code if pm.asset else None,
        "asset_location": pm.asset.location if pm.asset else None,
        "asset_category": pm.asset.category if pm.asset else None,
        "title": pm.title,
        "maintenance_type": pm.maintenance_type,
        "scheduled_date": pm.scheduled_date,
        "assigned_to_id": pm.assigned_to_id,
        "assignee": pm.assignee,
        "status": pm.status,
        "notes": pm.notes,
        "completed_at": pm.completed_at,
        "created_at": pm.created_at,
    }


def _add_history(
    db: Session,
    event_type: str,
    summary: str,
    details: Optional[str] = None,
    asset_id: Optional[int] = None,
    complaint_id: Optional[int] = None,
    performed_by_id: Optional[int] = None,
):
    log = MaintenanceHistory(
        asset_id=asset_id,
        complaint_id=complaint_id,
        performed_by_id=performed_by_id,
        event_type=event_type,
        summary=summary,
        details=details,
    )
    db.add(log)


def _generate_asset_code(category: str, db: Session) -> str:
    prefix_map = {
        "ac": "AC",
        "projector": "PRJ",
        "computer": "PC",
        "laboratory equipment": "LAB",
        "fans": "FAN",
        "electrical": "ELC",
        "network": "NET",
        "plumbing": "PLM",
        "furniture": "FUR",
    }
    prefix = prefix_map.get(category.strip().lower(), "AST")
    count = db.query(CampusAsset).count() + 101
    code = f"AST-{prefix}-{count}"
    while db.query(CampusAsset).filter(CampusAsset.asset_code == code).first():
        count += 1
        code = f"AST-{prefix}-{count}"
    return code


def _generate_ticket_code(db: Session) -> str:
    year = datetime.utcnow().year
    num = db.query(MaintenanceComplaint).count() + 1001
    code = f"CMP-{year}-{num}"
    while db.query(MaintenanceComplaint).filter(MaintenanceComplaint.ticket_code == code).first():
        num += 1
        code = f"CMP-{year}-{num}"
    return code


@router.get("/dashboard", response_model=MaintenanceDashboardOut)
def get_maintenance_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assets = db.query(CampusAsset).all()
    complaints = (
        db.query(MaintenanceComplaint)
        .options(
            joinedload(MaintenanceComplaint.asset),
            joinedload(MaintenanceComplaint.reporter),
            joinedload(MaintenanceComplaint.assignee),
        )
        .order_by(MaintenanceComplaint.created_at.desc())
        .all()
    )
    schedules = (
        db.query(PreventiveMaintenance)
        .options(
            joinedload(PreventiveMaintenance.asset),
            joinedload(PreventiveMaintenance.assignee),
        )
        .filter(PreventiveMaintenance.status != "COMPLETED")
        .order_by(PreventiveMaintenance.scheduled_date.asc())
        .all()
    )

    now = datetime.utcnow()
    due_threshold = now + timedelta(days=7)

    open_count = sum(1 for c in complaints if c.status == "OPEN")
    in_progress_count = sum(1 for c in complaints if c.status in ("ASSIGNED", "IN_PROGRESS"))
    resolved_count = sum(1 for c in complaints if c.status in ("RESOLVED", "CLOSED"))
    high_priority_count = sum(
        1 for c in complaints if c.priority == "HIGH" and c.status not in ("RESOLVED", "CLOSED")
    )

    # Preventive due counts assets/schedules due within 7 days or overdue
    due_schedule_asset_ids = {
        s.asset_id for s in schedules if s.status in ("DUE", "OVERDUE") or s.scheduled_date <= due_threshold
    }
    due_asset_ids = {
        a.id for a in assets if a.next_maintenance_due and a.next_maintenance_due <= due_threshold
    }
    preventive_due_count = len(due_schedule_asset_ids.union(due_asset_ids))

    cond_counter = Counter(a.condition for a in assets)
    condition_palette = [
        ("EXCELLENT", "Excellent", "#10b981"),
        ("GOOD", "Good", "#6366f1"),
        ("FAIR", "Fair", "#f59e0b"),
        ("NEEDS_REPAIR", "Needs Repair", "#f97316"),
        ("CRITICAL", "Critical", "#f43f5e"),
    ]
    asset_condition = [
        {
            "key": key,
            "name": label,
            "value": cond_counter.get(key, 0),
            "color": color,
        }
        for key, label, color in condition_palette
    ]

    return {
        "summary": {
            "total_assets": len(assets),
            "open_complaints": open_count,
            "in_progress": in_progress_count,
            "resolved_tickets": resolved_count,
            "high_priority": high_priority_count,
            "preventive_due": preventive_due_count,
        },
        "recent_incidents": [_serialize_complaint(c) for c in complaints[:6]],
        "asset_condition": asset_condition,
        "upcoming_maintenance": [_serialize_preventive(s) for s in schedules[:6]],
    }


@router.get("/analytics")
def get_maintenance_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return generate_ai_analytics(db)


@router.get("/technicians", response_model=List[UserBriefOut])
def get_technicians(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(User)
        .filter(User.role.in_(["TECHNICIAN", "ADMIN"]), User.is_active == True)
        .order_by(User.role.desc(), User.full_name.asc())
        .all()
    )


@router.get("/assets", response_model=List[CampusAssetOut])
def list_assets(
    search: Optional[str] = None,
    category: Optional[str] = None,
    department: Optional[str] = None,
    condition: Optional[str] = None,
    status_filter: Annotated[Optional[str], Query(alias="status")] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(CampusAsset).options(joinedload(CampusAsset.complaints))
    if category and category.upper() != "ALL":
        query = query.filter(CampusAsset.category.ilike(f"%{category}%"))
    if department and department.upper() != "ALL":
        query = query.filter(CampusAsset.department.ilike(f"%{department}%"))
    if condition and condition.upper() != "ALL":
        query = query.filter(CampusAsset.condition == condition.upper())
    if status_filter and status_filter.upper() != "ALL":
        query = query.filter(CampusAsset.status == status_filter.upper())
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (CampusAsset.name.ilike(term))
            | (CampusAsset.asset_code.ilike(term))
            | (CampusAsset.location.ilike(term))
            | (CampusAsset.department.ilike(term))
            | (CampusAsset.category.ilike(term))
        )

    assets = query.order_by(CampusAsset.created_at.desc()).all()
    return [_serialize_asset(a) for a in assets]


@router.get("/assets/lookup", response_model=CampusAssetDetailOut)
def lookup_asset_by_qr_or_code(
    code: str = Query(..., min_length=1),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw = code.strip()
    extracted_code = raw
    if raw.upper().startswith("CAMPUSPILOT:ASSET:"):
        extracted_code = raw.split(":", 2)[2].strip()

    asset = (
        db.query(CampusAsset)
        .options(
            joinedload(CampusAsset.complaints).joinedload(MaintenanceComplaint.reporter),
            joinedload(CampusAsset.complaints).joinedload(MaintenanceComplaint.assignee),
            joinedload(CampusAsset.history_logs).joinedload(MaintenanceHistory.performed_by),
            joinedload(CampusAsset.preventive_schedules).joinedload(PreventiveMaintenance.assignee),
        )
        .filter(
            (CampusAsset.qr_token == raw)
            | (CampusAsset.asset_code.ilike(extracted_code))
            | (CampusAsset.asset_code.ilike(raw))
        )
        .first()
    )
    if not asset:
        raise HTTPException(status_code=404, detail=f"No campus asset found matching code '{raw}'")

    return _build_asset_detail(asset)


def _build_asset_detail(asset: CampusAsset) -> Dict[str, Any]:
    data = _serialize_asset(asset)
    complaints = sorted(asset.complaints or [], key=lambda c: c.created_at, reverse=True)
    logs = sorted(asset.history_logs or [], key=lambda h: h.created_at, reverse=True)
    schedules = sorted(asset.preventive_schedules or [], key=lambda p: p.scheduled_date)
    data["complaints"] = [_serialize_complaint(c) for c in complaints]
    data["history_logs"] = logs
    data["preventive_schedules"] = [_serialize_preventive(s) for s in schedules]
    return data


@router.get("/assets/{asset_id}", response_model=CampusAssetDetailOut)
def get_asset_detail(
    asset_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    asset = (
        db.query(CampusAsset)
        .options(
            joinedload(CampusAsset.complaints).joinedload(MaintenanceComplaint.reporter),
            joinedload(CampusAsset.complaints).joinedload(MaintenanceComplaint.assignee),
            joinedload(CampusAsset.history_logs).joinedload(MaintenanceHistory.performed_by),
            joinedload(CampusAsset.preventive_schedules).joinedload(PreventiveMaintenance.assignee),
        )
        .filter(CampusAsset.id == asset_id)
        .first()
    )
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return _build_asset_detail(asset)


@router.post("/assets", response_model=CampusAssetOut, status_code=status.HTTP_201_CREATED)
def register_asset(
    req: CampusAssetCreate,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    asset_code = (req.asset_code or "").strip().upper()
    if not asset_code:
        asset_code = _generate_asset_code(req.category, db)
    else:
        existing = db.query(CampusAsset).filter(CampusAsset.asset_code == asset_code).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Asset ID '{asset_code}' already exists.")

    qr_token = f"CAMPUSPILOT:ASSET:{asset_code}"
    asset = CampusAsset(
        asset_code=asset_code,
        name=req.name.strip(),
        category=req.category.strip(),
        department=req.department.strip(),
        location=req.location.strip(),
        condition=(req.condition or "GOOD").upper(),
        status=(req.status or "OPERATIONAL").upper(),
        qr_token=qr_token,
        serial_number=req.serial_number,
        manufacturer=req.manufacturer,
        purchase_date=req.purchase_date,
        next_maintenance_due=req.next_maintenance_due or (datetime.utcnow() + timedelta(days=90)),
        notes=req.notes,
        created_by_id=current_user.id,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)

    _add_history(
        db,
        event_type="ASSET_REGISTERED",
        summary=f"Asset '{asset.name}' ({asset.asset_code}) registered",
        details=f"Department: {asset.department} | Location: {asset.location} | QR Token: {asset.qr_token}",
        asset_id=asset.id,
        performed_by_id=current_user.id,
    )
    db.commit()
    db.refresh(asset)
    return _serialize_asset(asset)


@router.put("/assets/{asset_id}", response_model=CampusAssetOut)
def update_asset(
    asset_id: int,
    req: CampusAssetUpdate,
    current_user: User = Depends(require_role(["ADMIN", "TECHNICIAN"])),
    db: Session = Depends(get_db),
):
    asset = db.query(CampusAsset).filter(CampusAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    changes: List[str] = []
    if req.name is not None and req.name.strip() != asset.name:
        asset.name = req.name.strip()
        changes.append("name")
    if req.category is not None and req.category.strip() != asset.category:
        asset.category = req.category.strip()
        changes.append("category")
    if req.department is not None and req.department.strip() != asset.department:
        asset.department = req.department.strip()
        changes.append("department")
    if req.location is not None and req.location.strip() != asset.location:
        asset.location = req.location.strip()
        changes.append("location")
    if req.condition is not None and req.condition.upper() != asset.condition:
        old_cond = asset.condition
        asset.condition = req.condition.upper()
        changes.append(f"condition ({old_cond} -> {asset.condition})")
    if req.status is not None and req.status.upper() != asset.status:
        old_st = asset.status
        asset.status = req.status.upper()
        changes.append(f"status ({old_st} -> {asset.status})")
    if req.serial_number is not None:
        asset.serial_number = req.serial_number
    if req.manufacturer is not None:
        asset.manufacturer = req.manufacturer
    if req.purchase_date is not None:
        asset.purchase_date = req.purchase_date
    if req.last_serviced_at is not None:
        asset.last_serviced_at = req.last_serviced_at
    if req.next_maintenance_due is not None:
        asset.next_maintenance_due = req.next_maintenance_due
    if req.notes is not None:
        asset.notes = req.notes

    _add_history(
        db,
        event_type="CONDITION_CHANGED" if any("condition" in c for c in changes) else "ASSET_UPDATED",
        summary=f"Asset '{asset.asset_code}' updated by {current_user.full_name}",
        details=", ".join(changes) if changes else "Asset metadata updated",
        asset_id=asset.id,
        performed_by_id=current_user.id,
    )
    db.commit()
    db.refresh(asset)
    return _serialize_asset(asset)


@router.post("/assets/{asset_id}/preventive", response_model=PreventiveMaintenanceOut)
def schedule_preventive_maintenance(
    asset_id: int,
    req: PreventiveMaintenanceCreate,
    current_user: User = Depends(require_role(["ADMIN", "TECHNICIAN"])),
    db: Session = Depends(get_db),
):
    asset = db.query(CampusAsset).filter(CampusAsset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    now = datetime.utcnow()
    sched_status = "DUE" if req.scheduled_date <= now + timedelta(days=3) else "UPCOMING"
    pm = PreventiveMaintenance(
        asset_id=asset.id,
        title=req.title.strip(),
        maintenance_type=(req.maintenance_type or "PREVENTIVE").upper(),
        scheduled_date=req.scheduled_date,
        assigned_to_id=req.assigned_to_id,
        status=sched_status,
        notes=req.notes,
    )
    asset.next_maintenance_due = req.scheduled_date
    db.add(pm)
    _add_history(
        db,
        event_type="PREVENTIVE_SCHEDULED",
        summary=f"Preventive task '{pm.title}' scheduled for {req.scheduled_date.strftime('%d %b %Y')}",
        asset_id=asset.id,
        performed_by_id=current_user.id,
    )
    db.commit()
    db.refresh(pm)
    return _serialize_preventive(pm)


@router.put("/preventive/{schedule_id}/complete", response_model=PreventiveMaintenanceOut)
def complete_preventive_maintenance(
    schedule_id: int,
    current_user: User = Depends(require_role(["ADMIN", "TECHNICIAN"])),
    db: Session = Depends(get_db),
):
    pm = (
        db.query(PreventiveMaintenance)
        .options(joinedload(PreventiveMaintenance.asset), joinedload(PreventiveMaintenance.assignee))
        .filter(PreventiveMaintenance.id == schedule_id)
        .first()
    )
    if not pm:
        raise HTTPException(status_code=404, detail="Preventive schedule not found")

    now = datetime.utcnow()
    pm.status = "COMPLETED"
    pm.completed_at = now
    if pm.asset:
        pm.asset.last_serviced_at = now
        pm.asset.next_maintenance_due = now + timedelta(days=90)
        if pm.asset.condition in ("FAIR", "NEEDS_REPAIR"):
            pm.asset.condition = "GOOD"
        pm.asset.status = "OPERATIONAL"

    _add_history(
        db,
        event_type="PREVENTIVE_SERVICE",
        summary=f"Preventive maintenance completed: {pm.title}",
        details=f"Completed by {current_user.full_name}. Next cycle due in 90 days.",
        asset_id=pm.asset_id,
        performed_by_id=current_user.id,
    )
    db.commit()
    db.refresh(pm)
    return _serialize_preventive(pm)


@router.post("/upload-image")
async def upload_complaint_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Allowed: JPG, JPEG, PNG, WEBP, GIF.",
        )

    content = await file.read()
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image size exceeds 5 MB limit.")

    maint_upload_dir = os.path.join(settings.UPLOAD_DIR, "maintenance")
    os.makedirs(maint_upload_dir, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(maint_upload_dir, filename)

    async with aiofiles.open(file_path, "wb") as out_file:
        await out_file.write(content)

    return {"image_url": f"/uploads/maintenance/{filename}", "filename": filename}


@router.post("/ai/analyze", response_model=AIAnalyzeResponse)
def analyze_complaint_preview(
    req: AIAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    asset = None
    if req.asset_id:
        asset = db.query(CampusAsset).filter(CampusAsset.id == req.asset_id).first()

    historical = db.query(MaintenanceComplaint).order_by(MaintenanceComplaint.created_at.desc()).all()
    return analyze_complaint_with_ai(
        title=req.title or "",
        description=req.description,
        asset=asset,
        historical_complaints=historical,
    )


@router.get("/complaints", response_model=List[ComplaintOut])
def list_complaints(
    status_filter: Annotated[Optional[str], Query(alias="status")] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    asset_id: Optional[int] = None,
    search: Optional[str] = None,
    mine_only: bool = False,
    assigned_to_me: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(MaintenanceComplaint).options(
        joinedload(MaintenanceComplaint.asset),
        joinedload(MaintenanceComplaint.reporter),
        joinedload(MaintenanceComplaint.assignee),
    )

    if status_filter and status_filter.upper() != "ALL":
        query = query.filter(MaintenanceComplaint.status == status_filter.upper())
    if priority and priority.upper() != "ALL":
        query = query.filter(MaintenanceComplaint.priority == priority.upper())
    if category and category.upper() != "ALL":
        query = query.filter(MaintenanceComplaint.category.ilike(f"%{category}%"))
    if asset_id:
        query = query.filter(MaintenanceComplaint.asset_id == asset_id)
    if mine_only:
        query = query.filter(MaintenanceComplaint.reported_by_id == current_user.id)
    if assigned_to_me:
        query = query.filter(MaintenanceComplaint.assigned_to_id == current_user.id)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (MaintenanceComplaint.ticket_code.ilike(term))
            | (MaintenanceComplaint.title.ilike(term))
            | (MaintenanceComplaint.description.ilike(term))
            | (MaintenanceComplaint.location_snapshot.ilike(term))
        )

    complaints = query.order_by(MaintenanceComplaint.created_at.desc()).all()
    return [_serialize_complaint(c) for c in complaints]


@router.get("/complaints/{complaint_id}", response_model=ComplaintDetailOut)
def get_complaint_detail(
    complaint_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    complaint = (
        db.query(MaintenanceComplaint)
        .options(
            joinedload(MaintenanceComplaint.asset),
            joinedload(MaintenanceComplaint.reporter),
            joinedload(MaintenanceComplaint.assignee),
            joinedload(MaintenanceComplaint.history_logs).joinedload(MaintenanceHistory.performed_by),
        )
        .filter(MaintenanceComplaint.id == complaint_id)
        .first()
    )
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    data = _serialize_complaint(complaint)
    data["history_logs"] = sorted(complaint.history_logs or [], key=lambda h: h.created_at, reverse=True)
    return data


@router.post("/complaints", response_model=ComplaintOut, status_code=status.HTTP_201_CREATED)
def submit_complaint(
    req: ComplaintCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    asset = None
    if req.asset_id:
        asset = db.query(CampusAsset).filter(CampusAsset.id == req.asset_id).first()
        if not asset:
            raise HTTPException(status_code=404, detail="Selected campus asset not found")

    historical = db.query(MaintenanceComplaint).order_by(MaintenanceComplaint.created_at.desc()).all()
    ai_result = analyze_complaint_with_ai(
        title=req.title,
        description=req.description,
        asset=asset,
        historical_complaints=historical,
    )

    chosen_category = (req.category or "").strip() or ai_result["suggested_category"]
    chosen_priority = (req.priority or "").strip().upper() or ai_result["recommended_priority"]
    if chosen_priority not in ("LOW", "MEDIUM", "HIGH"):
        chosen_priority = ai_result["recommended_priority"]

    ticket_code = _generate_ticket_code(db)
    complaint = MaintenanceComplaint(
        ticket_code=ticket_code,
        asset_id=asset.id if asset else None,
        reported_by_id=current_user.id,
        title=req.title.strip(),
        description=req.description.strip(),
        category=chosen_category,
        priority=chosen_priority,
        status="OPEN",
        location_snapshot=req.location_snapshot or (asset.location if asset else "Campus Facility"),
        image_url=req.image_url,
        ai_suggested_category=ai_result["suggested_category"],
        ai_recommended_priority=ai_result["recommended_priority"],
        ai_confidence=ai_result["confidence"],
        ai_suggested_actions=json.dumps(ai_result["suggested_actions"]),
        ai_repeated_issue=ai_result["is_repeated_issue"],
        ai_repeat_count=ai_result["repeat_count"],
        ai_analysis_summary=ai_result["analysis_summary"],
    )
    db.add(complaint)

    if asset and chosen_priority == "HIGH" and asset.condition in ("EXCELLENT", "GOOD", "FAIR"):
        asset.condition = "NEEDS_REPAIR"

    db.commit()
    db.refresh(complaint)

    _add_history(
        db,
        event_type="COMPLAINT_REPORTED",
        summary=f"Ticket {ticket_code} reported ({chosen_priority} priority)",
        details=ai_result["analysis_summary"],
        asset_id=asset.id if asset else None,
        complaint_id=complaint.id,
        performed_by_id=current_user.id,
    )

    # Notify active technicians and admins for HIGH priority or repeated issues
    staff_users = db.query(User).filter(User.role.in_(["ADMIN", "TECHNICIAN"]), User.is_active == True).all()
    for staff in staff_users:
        if staff.id != current_user.id:
            db.add(
                Notification(
                    user_id=staff.id,
                    title=f"Maintenance Ticket {ticket_code} ({chosen_priority})",
                    message=f"{current_user.full_name} reported '{complaint.title}'"
                    + (f" on {asset.name}" if asset else ""),
                    notification_type="MAINTENANCE",
                    link_url="/student/maintenance",
                )
            )

    db.commit()
    complaint = (
        db.query(MaintenanceComplaint)
        .options(
            joinedload(MaintenanceComplaint.asset),
            joinedload(MaintenanceComplaint.reporter),
            joinedload(MaintenanceComplaint.assignee),
        )
        .filter(MaintenanceComplaint.id == complaint.id)
        .first()
    )
    return _serialize_complaint(complaint)


@router.put("/complaints/{complaint_id}/assign", response_model=ComplaintOut)
def assign_complaint(
    complaint_id: int,
    req: ComplaintAssign,
    current_user: User = Depends(require_role(["ADMIN", "TECHNICIAN"])),
    db: Session = Depends(get_db),
):
    complaint = db.query(MaintenanceComplaint).filter(MaintenanceComplaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    tech = db.query(User).filter(User.id == req.assigned_to_id, User.is_active == True).first()
    if not tech or tech.role not in ("TECHNICIAN", "ADMIN"):
        raise HTTPException(status_code=400, detail="Assignee must be an active technician or admin")

    complaint.assigned_to_id = tech.id
    if complaint.status == "OPEN":
        complaint.status = "ASSIGNED"

    _add_history(
        db,
        event_type="COMPLAINT_ASSIGNED",
        summary=f"Assigned to {tech.full_name}",
        details=req.notes or f"Assigned by {current_user.full_name}",
        asset_id=complaint.asset_id,
        complaint_id=complaint.id,
        performed_by_id=current_user.id,
    )

    db.add(
        Notification(
            user_id=tech.id,
            title=f"Assigned Ticket {complaint.ticket_code}",
            message=f"You have been assigned '{complaint.title}' ({complaint.priority} priority).",
            notification_type="MAINTENANCE",
            link_url="/student/maintenance",
        )
    )
    db.commit()

    complaint = (
        db.query(MaintenanceComplaint)
        .options(
            joinedload(MaintenanceComplaint.asset),
            joinedload(MaintenanceComplaint.reporter),
            joinedload(MaintenanceComplaint.assignee),
        )
        .filter(MaintenanceComplaint.id == complaint.id)
        .first()
    )
    return _serialize_complaint(complaint)


@router.put("/complaints/{complaint_id}/status", response_model=ComplaintOut)
def update_complaint_status(
    complaint_id: int,
    req: ComplaintStatusUpdate,
    current_user: User = Depends(require_role(["ADMIN", "TECHNICIAN"])),
    db: Session = Depends(get_db),
):
    complaint = db.query(MaintenanceComplaint).filter(MaintenanceComplaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    new_status = req.status.strip().upper()
    allowed_statuses = {"OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"}
    if new_status not in allowed_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status '{new_status}'")

    old_status = complaint.status
    complaint.status = new_status
    if req.resolution_notes is not None and req.resolution_notes.strip():
        complaint.resolution_notes = req.resolution_notes.strip()

    if not complaint.assigned_to_id and current_user.role == "TECHNICIAN":
        complaint.assigned_to_id = current_user.id

    if new_status in ("RESOLVED", "CLOSED"):
        complaint.resolved_at = datetime.utcnow()
        if complaint.asset:
            complaint.asset.last_serviced_at = datetime.utcnow()
            complaint.asset.status = "OPERATIONAL"
            complaint.asset.condition = (req.asset_condition or "GOOD").upper()
    elif new_status == "IN_PROGRESS" and complaint.asset:
        complaint.asset.status = "UNDER_MAINTENANCE"
        if req.asset_condition:
            complaint.asset.condition = req.asset_condition.upper()

    _add_history(
        db,
        event_type="COMPLAINT_RESOLVED" if new_status in ("RESOLVED", "CLOSED") else "STATUS_UPDATED",
        summary=f"Status updated: {old_status} -> {new_status}",
        details=req.resolution_notes or f"Updated by {current_user.full_name}",
        asset_id=complaint.asset_id,
        complaint_id=complaint.id,
        performed_by_id=current_user.id,
    )

    if complaint.reported_by_id != current_user.id:
        db.add(
            Notification(
                user_id=complaint.reported_by_id,
                title=f"Maintenance Update: {complaint.ticket_code}",
                message=f"Your complaint '{complaint.title}' is now {new_status.replace('_', ' ')}.",
                notification_type="MAINTENANCE",
                link_url="/student/maintenance",
            )
        )

    db.commit()
    complaint = (
        db.query(MaintenanceComplaint)
        .options(
            joinedload(MaintenanceComplaint.asset),
            joinedload(MaintenanceComplaint.reporter),
            joinedload(MaintenanceComplaint.assignee),
        )
        .filter(MaintenanceComplaint.id == complaint.id)
        .first()
    )
    return _serialize_complaint(complaint)
