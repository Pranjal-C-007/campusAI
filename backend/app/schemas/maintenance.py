from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel


class UserBriefOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str

    class Config:
        from_attributes = True


class CampusAssetCreate(BaseModel):
    asset_code: Optional[str] = None
    name: str
    category: str
    department: str
    location: str
    condition: Optional[str] = "GOOD"
    status: Optional[str] = "OPERATIONAL"
    serial_number: Optional[str] = None
    manufacturer: Optional[str] = None
    purchase_date: Optional[str] = None
    next_maintenance_due: Optional[datetime] = None
    notes: Optional[str] = None


class CampusAssetUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    condition: Optional[str] = None
    status: Optional[str] = None
    serial_number: Optional[str] = None
    manufacturer: Optional[str] = None
    purchase_date: Optional[str] = None
    last_serviced_at: Optional[datetime] = None
    next_maintenance_due: Optional[datetime] = None
    notes: Optional[str] = None


class MaintenanceHistoryOut(BaseModel):
    id: int
    asset_id: Optional[int] = None
    complaint_id: Optional[int] = None
    event_type: str
    summary: str
    details: Optional[str] = None
    performed_by: Optional[UserBriefOut] = None
    created_at: datetime

    class Config:
        from_attributes = True


class PreventiveMaintenanceCreate(BaseModel):
    title: str
    maintenance_type: Optional[str] = "PREVENTIVE"
    scheduled_date: datetime
    assigned_to_id: Optional[int] = None
    notes: Optional[str] = None


class PreventiveMaintenanceOut(BaseModel):
    id: int
    asset_id: int
    asset_name: Optional[str] = None
    asset_code: Optional[str] = None
    asset_location: Optional[str] = None
    asset_category: Optional[str] = None
    title: str
    maintenance_type: str
    scheduled_date: datetime
    assigned_to_id: Optional[int] = None
    assignee: Optional[UserBriefOut] = None
    status: str
    notes: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class CampusAssetOut(BaseModel):
    id: int
    asset_code: str
    name: str
    category: str
    department: str
    location: str
    condition: str
    status: str
    qr_token: str
    serial_number: Optional[str] = None
    manufacturer: Optional[str] = None
    purchase_date: Optional[str] = None
    last_serviced_at: Optional[datetime] = None
    next_maintenance_due: Optional[datetime] = None
    notes: Optional[str] = None
    complaint_count: Optional[int] = 0
    open_complaint_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AIAnalyzeRequest(BaseModel):
    asset_id: Optional[int] = None
    title: Optional[str] = ""
    description: str


class SimilarComplaintRef(BaseModel):
    id: int
    ticket_code: str
    title: str
    status: str
    priority: str
    similarity: float
    created_at: datetime


class AIAnalyzeResponse(BaseModel):
    suggested_category: str
    recommended_priority: str
    confidence: float
    priority_reasons: List[str]
    suggested_actions: List[str]
    is_repeated_issue: bool
    repeat_count: int
    similar_complaints: List[SimilarComplaintRef]
    analysis_summary: str


class ComplaintCreate(BaseModel):
    asset_id: Optional[int] = None
    title: str
    description: str
    category: Optional[str] = None
    priority: Optional[str] = None
    location_snapshot: Optional[str] = None
    image_url: Optional[str] = None


class ComplaintAssign(BaseModel):
    assigned_to_id: int
    notes: Optional[str] = None


class ComplaintStatusUpdate(BaseModel):
    status: str  # OPEN, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED
    resolution_notes: Optional[str] = None
    asset_condition: Optional[str] = None


class AssetBriefOut(BaseModel):
    id: int
    asset_code: str
    name: str
    category: str
    department: str
    location: str
    condition: str
    status: str
    qr_token: str

    class Config:
        from_attributes = True


class ComplaintOut(BaseModel):
    id: int
    ticket_code: str
    asset_id: Optional[int] = None
    asset: Optional[AssetBriefOut] = None
    reported_by_id: int
    reporter: Optional[UserBriefOut] = None
    assigned_to_id: Optional[int] = None
    assignee: Optional[UserBriefOut] = None
    title: str
    description: str
    category: str
    priority: str
    status: str
    location_snapshot: Optional[str] = None
    image_url: Optional[str] = None
    ai_suggested_category: Optional[str] = None
    ai_recommended_priority: Optional[str] = None
    ai_confidence: Optional[float] = None
    ai_suggested_actions: List[str] = []
    ai_repeated_issue: bool = False
    ai_repeat_count: int = 0
    ai_analysis_summary: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ComplaintDetailOut(ComplaintOut):
    history_logs: List[MaintenanceHistoryOut] = []


class CampusAssetDetailOut(CampusAssetOut):
    complaints: List[ComplaintOut] = []
    history_logs: List[MaintenanceHistoryOut] = []
    preventive_schedules: List[PreventiveMaintenanceOut] = []


class MaintenanceDashboardOut(BaseModel):
    summary: Dict[str, int]
    recent_incidents: List[ComplaintOut]
    asset_condition: List[Dict[str, Any]]
    upcoming_maintenance: List[PreventiveMaintenanceOut]
