from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator

SUMMARY_LENGTHS = ["short", "medium", "detailed"]


def _normalize_length(v: Optional[str]) -> str:
    cleaned = (v or "medium").strip().lower()
    if cleaned not in SUMMARY_LENGTHS:
        raise ValueError("Summary length must be one of: short, medium, detailed.")
    return cleaned


class SummaryTextRequest(BaseModel):
    title: Optional[str] = None
    text: str = Field(..., min_length=15)
    length: str = "medium"

    @field_validator("length")
    @classmethod
    def validate_len(cls, v: str) -> str:
        return _normalize_length(v)


class SummaryNoticeRequest(BaseModel):
    length: str = "medium"

    @field_validator("length")
    @classmethod
    def validate_len(cls, v: str) -> str:
        return _normalize_length(v)


class SummaryRegenerateRequest(BaseModel):
    length: str = "medium"

    @field_validator("length")
    @classmethod
    def validate_len(cls, v: str) -> str:
        return _normalize_length(v)


class DocumentSummaryOut(BaseModel):
    id: int
    user_id: int
    source_type: str
    notice_id: Optional[int] = None
    title: str
    original_text: str
    file_name: Optional[str] = None
    file_url: Optional[str] = None
    length: str
    summary_text: str
    key_points: List[str] = []
    important_dates: Optional[str] = None
    deadline: Optional[str] = None
    event_name: Optional[str] = None
    venue: Optional[str] = None
    eligibility: Optional[str] = None
    required_action: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
