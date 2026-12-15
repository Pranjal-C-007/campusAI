from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator, model_validator

EVENT_CATEGORIES = [
    "Technical",
    "Cultural",
    "Sports",
    "Workshops",
    "Seminars",
    "Hackathons",
    "Placement activities",
]


def _normalize_event_category(value: Optional[str]) -> str:
    if not value:
        return "Technical"
    cleaned = value.strip().lower()
    for cat in EVENT_CATEGORIES:
        if cat.lower() == cleaned:
            return cat
    raise ValueError(f"Category must be one of: {', '.join(EVENT_CATEGORIES)}")


class EventCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10)
    category: str = "Technical"
    start_datetime: datetime
    end_datetime: datetime
    venue: str = Field(..., min_length=2, max_length=200)
    organizer: str = Field(..., min_length=2, max_length=150)
    department_id: Optional[int] = None
    capacity: int = Field(100, ge=1, le=5000)
    registration_deadline: Optional[datetime] = None
    image_url: Optional[str] = None
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None
    publish_notice: bool = True

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        return _normalize_event_category(v)

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_datetime <= self.start_datetime:
            raise ValueError("Event end time must be after start time.")
        return self


class EventUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    description: Optional[str] = Field(None, min_length=10)
    category: Optional[str] = None
    start_datetime: Optional[datetime] = None
    end_datetime: Optional[datetime] = None
    venue: Optional[str] = Field(None, min_length=2, max_length=200)
    organizer: Optional[str] = Field(None, min_length=2, max_length=150)
    department_id: Optional[int] = None
    capacity: Optional[int] = Field(None, ge=1, le=5000)
    registration_deadline: Optional[datetime] = None
    image_url: Optional[str] = None
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return _normalize_event_category(v)


class EventOut(BaseModel):
    id: int
    title: str
    description: str
    category: str
    start_datetime: datetime
    end_datetime: datetime
    venue: str
    organizer: str
    department_id: Optional[int] = None
    department_name: Optional[str] = None
    capacity: int
    registered_count: int = 0
    seats_available: int = 0
    is_full: bool = False
    registration_deadline: Optional[datetime] = None
    image_url: Optional[str] = None
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None
    status: str
    notice_id: Optional[int] = None
    created_by_id: Optional[int] = None
    is_registered: bool = False
    my_registration_status: Optional[str] = None
    reminder_enabled: bool = False
    can_register: bool = False
    can_cancel: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class EventRegistrationOut(BaseModel):
    id: int
    event_id: int
    user_id: int
    status: str
    reminder_enabled: bool
    registered_at: datetime
    cancelled_at: Optional[datetime] = None

    class Config:
        from_attributes = True
