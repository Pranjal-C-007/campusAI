from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator

NOTICE_CATEGORIES = [
    "Academic",
    "Examination",
    "Events",
    "Placement",
    "General",
    "Urgent",
]

NOTICE_PRIORITIES = ["NORMAL", "IMPORTANT", "URGENT"]

TARGET_GROUPS = [
    "ALL",
    "STUDENTS",
    "FACULTY",
    "FIRST_YEAR",
    "SECOND_YEAR",
    "THIRD_YEAR",
    "FINAL_YEAR",
    "THIRD_FINAL_YEAR",
]


def _normalize_category(value: Optional[str]) -> str:
    if not value:
        return "General"
    cleaned = value.strip().lower()
    for cat in NOTICE_CATEGORIES:
        if cat.lower() == cleaned:
            return cat
    raise ValueError(f"Category must be one of: {', '.join(NOTICE_CATEGORIES)}")


def _normalize_priority(value: Optional[str]) -> str:
    if not value:
        return "NORMAL"
    cleaned = value.strip().upper()
    if cleaned not in NOTICE_PRIORITIES:
        raise ValueError(f"Priority must be one of: {', '.join(NOTICE_PRIORITIES)}")
    return cleaned


class NoticeSummaryOut(BaseModel):
    id: int
    extracted_title: Optional[str] = None
    summary: str
    event_date: Optional[str] = None
    event_time: Optional[str] = None
    venue: Optional[str] = None
    deadline: Optional[str] = None
    target_audience: Optional[str] = None
    required_action: Optional[str] = None
    eligibility: Optional[str] = None
    key_points: List[str] = []

    class Config:
        from_attributes = True


class NoticeCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    content: str = Field(..., min_length=10)
    category: Optional[str] = "General"
    target_audience: Optional[str] = "ALL"
    target_group: Optional[str] = "ALL"
    priority: Optional[str] = "NORMAL"
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None
    department_id: Optional[int] = None
    expiry_date: Optional[datetime] = None
    auto_summarize: Optional[bool] = True

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> str:
        return _normalize_category(v)

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: Optional[str]) -> str:
        return _normalize_priority(v)


class NoticeUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    content: Optional[str] = Field(None, min_length=10)
    category: Optional[str] = None
    target_audience: Optional[str] = None
    target_group: Optional[str] = None
    priority: Optional[str] = None
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None
    department_id: Optional[int] = None
    expiry_date: Optional[datetime] = None
    is_published: Optional[bool] = None
    is_archived: Optional[bool] = None
    re_summarize: Optional[bool] = True

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return _normalize_category(v)

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return _normalize_priority(v)


class NoticeReadStateUpdate(BaseModel):
    is_read: bool


class NoticeBookmarkUpdate(BaseModel):
    is_bookmarked: Optional[bool] = None


class NoticeOut(BaseModel):
    id: int
    title: str
    content: str
    category: str = "General"
    target_audience: str
    target_group: str = "ALL"
    priority: str
    attachment_url: Optional[str] = None
    attachment_name: Optional[str] = None
    department_id: Optional[int] = None
    department_name: Optional[str] = None
    publisher_id: Optional[int] = None
    publisher_name: Optional[str] = None
    expiry_date: Optional[datetime] = None
    is_published: bool
    is_archived: bool = False
    is_expired: bool = False
    is_read: bool = False
    is_bookmarked: bool = False
    event_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    summary: Optional[NoticeSummaryOut] = None

    class Config:
        from_attributes = True


class SummarizeTextInput(BaseModel):
    text: str
    title_hint: Optional[str] = None
    length: Optional[str] = "medium"
