from pydantic import BaseModel
from typing import Optional


class StudySpotOut(BaseModel):
    id: int
    name: str
    location_details: str
    capacity: int
    noise_level: str
    has_wifi: bool
    has_charging: bool
    has_computers: bool
    is_available: bool
    crowd_status: str
    best_for: str
    description: Optional[str] = None
    building_id: Optional[int] = None

    class Config:
        from_attributes = True


class StudySpotFilter(BaseModel):
    noise_level: Optional[str] = None
    has_wifi: Optional[bool] = None
    has_charging: Optional[bool] = None
    has_computers: Optional[bool] = None
    is_available: Optional[bool] = None
