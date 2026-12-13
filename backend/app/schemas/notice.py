from pydantic import BaseModel
from typing import Optional
from datetime import datetime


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

    class Config:
        from_attributes = True


class NoticeCreate(BaseModel):
    title: str
    content: str
    target_audience: Optional[str] = "ALL"
    priority: Optional[str] = "NORMAL"
    attachment_url: Optional[str] = None
    department_id: Optional[int] = None
    auto_summarize: Optional[bool] = True


class NoticeOut(BaseModel):
    id: int
    title: str
    content: str
    target_audience: str
    priority: str
    attachment_url: Optional[str] = None
    is_published: bool
    created_at: datetime
    summary: Optional[NoticeSummaryOut] = None

    class Config:
        from_attributes = True


class SummarizeTextInput(BaseModel):
    text: str
    title_hint: Optional[str] = None
