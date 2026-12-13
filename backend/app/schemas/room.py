from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, time


class BuildingOut(BaseModel):
    id: int
    name: str
    code: str
    description: Optional[str] = None
    total_floors: int
    latitude: Optional[str] = None
    longitude: Optional[str] = None

    class Config:
        from_attributes = True


class FloorOut(BaseModel):
    id: int
    floor_number: int
    name: str
    building_id: int

    class Config:
        from_attributes = True


class RoomScheduleOut(BaseModel):
    id: int
    day_of_week: int
    start_time: time
    end_time: time
    subject: str
    faculty_name: Optional[str] = None
    batch: Optional[str] = None

    class Config:
        from_attributes = True


class RoomOut(BaseModel):
    id: int
    room_number: str
    name: Optional[str] = None
    building_id: int
    floor_id: int
    building_name: Optional[str] = None
    floor_number: Optional[int] = None
    room_type: str
    capacity: int
    has_projector: bool
    has_ac: bool
    has_computers: bool
    status: str = "AVAILABLE"  # AVAILABLE, OCCUPIED, RESERVED
    current_occupant: Optional[str] = None
    next_occupied_period: Optional[str] = None

    class Config:
        from_attributes = True


class RoomReservationCreate(BaseModel):
    room_id: int
    purpose: str
    start_datetime: datetime
    end_datetime: datetime


class RoomReservationOut(BaseModel):
    id: int
    room_id: int
    user_id: int
    purpose: str
    start_datetime: datetime
    end_datetime: datetime
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
