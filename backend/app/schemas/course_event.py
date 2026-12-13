from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field

from app.schemas.bus import BusRouteOut
from app.schemas.notice import NoticeOut
from app.schemas.notification import NotificationOut


class CourseCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=20)
    title: str = Field(..., min_length=2, max_length=150)
    description: Optional[str] = None
    department_id: Optional[int] = None
    semester: int = Field(default=1, ge=1, le=10)
    credits: int = Field(default=4, ge=1, le=10)
    schedule_info: Optional[str] = Field(default=None, max_length=150)
    room_code: Optional[str] = Field(default=None, max_length=50)


class CourseOut(BaseModel):
    id: int
    code: str
    title: str
    description: Optional[str] = None
    department_id: Optional[int] = None
    department_code: Optional[str] = None
    faculty_id: Optional[int] = None
    faculty_name: Optional[str] = None
    semester: int
    credits: int
    schedule_info: Optional[str] = None
    room_code: Optional[str] = None
    is_active: bool
    enrolled_count: int = 0
    is_enrolled: bool = False

    model_config = ConfigDict(from_attributes=True)


EventType = Literal["WORKSHOP", "HACKATHON", "PLACEMENT", "SEMINAR", "DEADLINE", "EXAM", "CULTURAL", "EVENT"]


class EventCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    event_type: EventType = "EVENT"
    event_date: datetime
    end_date: Optional[datetime] = None
    registration_deadline: Optional[datetime] = None
    venue: Optional[str] = Field(default=None, max_length=150)
    department_id: Optional[int] = None
    course_id: Optional[int] = None
    target_audience: str = Field(default="ALL", max_length=100)
    notify_users: bool = False


class EventOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    event_type: str
    event_date: datetime
    end_date: Optional[datetime] = None
    registration_deadline: Optional[datetime] = None
    venue: Optional[str] = None
    department_id: Optional[int] = None
    course_id: Optional[int] = None
    organizer_id: Optional[int] = None
    target_audience: str
    is_published: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DashboardUserSummary(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    department_id: Optional[int] = None
    department_code: Optional[str] = None
    department_name: Optional[str] = None


class DashboardSummaryOut(BaseModel):
    user: DashboardUserSummary
    stats: Dict[str, Any]
    courses: List[CourseOut]
    upcoming_events: List[EventOut]
    recent_announcements: List[NoticeOut]
    recent_notifications: List[NotificationOut]
    bus_routes: List[BusRouteOut]
