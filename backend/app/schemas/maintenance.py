from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


# Status History Schemas
class StatusHistoryOut(BaseModel):
    id: int
    complaint_id: int
    previous_status: str
    new_status: str
    changed_by: str
    note: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Maintenance Log Schemas
class MaintenanceLogCreate(BaseModel):
    service_type: str = "PREVENTIVE"  # PREVENTIVE, INSPECTION, CORRECTIVE, CALIBRATION
    technician: str
    findings: str
    actions_taken: str
    condition_after: str = "GOOD"
    next_scheduled_date: Optional[str] = None


class MaintenanceLogOut(BaseModel):
    id: int
    asset_id: str
    service_type: str
    technician: str
    findings: str
    actions_taken: str
    condition_after: str
    serviced_at: datetime
    next_scheduled_date: Optional[str] = None

    class Config:
        from_attributes = True


# Asset Schemas
class MaintenanceAssetCreate(BaseModel):
    asset_id: str = Field(..., description="Unique asset ID, e.g., AST-AC-101")
    name: str = Field(..., description="Descriptive asset name")
    category: str = Field(..., description="HVAC, PROJECTOR, COMPUTER, LAB_EQUIPMENT, PRINTER, ELECTRICAL, PLUMBING, FURNITURE, OTHER")
    building: str
    room_number: str
    department: str
    condition: str = "GOOD"  # EXCELLENT, GOOD, FAIR, POOR, CRITICAL
    install_date: Optional[str] = None
    last_serviced_date: Optional[str] = None
    next_maintenance_date: Optional[str] = None
    qr_data: Optional[str] = None


class MaintenanceAssetOut(BaseModel):
    id: int
    asset_id: str
    name: str
    category: str
    building: str
    room_number: str
    department: str
    condition: str
    install_date: Optional[str] = None
    last_serviced_date: Optional[str] = None
    next_maintenance_date: Optional[str] = None
    qr_data: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Complaint Schemas
class MaintenanceComplaintCreate(BaseModel):
    asset_id: Optional[str] = None
    title: str
    description: str
    category: str
    priority: str = "MEDIUM"  # LOW, MEDIUM, HIGH, CRITICAL
    image_url: Optional[str] = None


class MaintenanceComplaintStatusUpdate(BaseModel):
    status: str  # SUBMITTED, ASSIGNED, IN_PROGRESS, ON_HOLD, RESOLVED, CLOSED
    assigned_to: Optional[str] = None
    repair_notes: Optional[str] = None
    resolution_details: Optional[str] = None
    downtime_hours: Optional[float] = None
    priority: Optional[str] = None


class MaintenanceComplaintOut(BaseModel):
    id: int
    ticket_id: str
    asset_id: Optional[str] = None
    user_id: int
    reporter_name: str
    reporter_role: str
    title: str
    description: str
    category: str
    priority: str
    status: str
    assigned_to: Optional[str] = None
    image_url: Optional[str] = None
    repair_notes: Optional[str] = None
    resolution_details: Optional[str] = None
    downtime_hours: float = 0.0
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    asset: Optional[MaintenanceAssetOut] = None

    class Config:
        from_attributes = True


class MaintenanceComplaintDetailOut(MaintenanceComplaintOut):
    status_history: List[StatusHistoryOut] = []


class MaintenanceAssetDetailOut(MaintenanceAssetOut):
    complaints: List[MaintenanceComplaintOut] = []
    logs: List[MaintenanceLogOut] = []


# AI and Analytics Schemas
class AISuggestRequest(BaseModel):
    title: str
    description: str
    asset_id: Optional[str] = None


class AISuggestResponse(BaseModel):
    suggested_category: str
    confidence: float
    suggested_priority: str
    reasoning: str
    is_recurring_issue: bool
    past_incident_count: int
    recommended_action: str


class MaintenanceAnalyticsOut(BaseModel):
    total_assets: int
    open_complaints: int
    in_progress_complaints: int
    resolved_complaints: int
    high_priority_issues: int
    preventive_due: int
    assets_by_condition: Dict[str, int]
    complaints_by_category: Dict[str, int]
    complaints_by_building: Dict[str, int]
    complaints_by_priority: Dict[str, int]
    complaints_by_status: Dict[str, int]
    monthly_trends: List[Dict[str, Any]]
    recurring_failures: List[Dict[str, Any]]
    upcoming_schedules: List[Dict[str, Any]]
