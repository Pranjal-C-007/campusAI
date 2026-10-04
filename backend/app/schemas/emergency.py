from pydantic import BaseModel
from typing import Optional


class EmergencyContactOut(BaseModel):
    id: int
    name: str
    role_title: str
    phone_number: str
    alternate_phone: Optional[str] = None
    category: str
    location_on_campus: str
    is_active: bool
    is_24_7: bool
    description: Optional[str] = None

    class Config:
        from_attributes = True


class SOSAlertRequest(BaseModel):
    category: str  # MEDICAL, SECURITY, FIRE, WOMEN_SAFETY, OTHER
    current_location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    message: Optional[str] = None


class SOSAlertResponse(BaseModel):
    status: str
    alert_id: str
    message: str
    timestamp: str
    dispatched_to: str
    primary_helpline: str
