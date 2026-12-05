from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class LostItemCreate(BaseModel):
    title: str
    description: str
    category: str
    color: Optional[str] = None
    location: str
    date_lost: Optional[str] = None
    time_lost: Optional[str] = None
    image_url: Optional[str] = None


class FoundItemCreate(BaseModel):
    title: str
    description: str
    category: str
    color: Optional[str] = None
    location: str
    date_found: Optional[str] = None
    time_found: Optional[str] = None
    image_url: Optional[str] = None
    current_storage_location: Optional[str] = "Campus Security Desk"


class LostFoundMatchOut(BaseModel):
    id: int
    match_score: float
    match_reasons: str
    status: str
    created_at: datetime
    found_item_id: int
    lost_item_id: int

    class Config:
        from_attributes = True


class LostItemOut(BaseModel):
    id: int
    user_id: int
    title: str
    description: str
    category: str
    color: Optional[str] = None
    location: str
    date_lost: Optional[str] = None
    time_lost: Optional[str] = None
    image_url: Optional[str] = None
    status: str
    created_at: datetime
    matches: List[LostFoundMatchOut] = []

    class Config:
        from_attributes = True


class FoundItemOut(BaseModel):
    id: int
    user_id: int
    title: str
    description: str
    category: str
    color: Optional[str] = None
    location: str
    date_found: Optional[str] = None
    time_found: Optional[str] = None
    image_url: Optional[str] = None
    current_storage_location: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class MatchDetailOut(BaseModel):
    match_id: int
    lost_item: LostItemOut
    found_item: FoundItemOut
    score: float
    reasons: List[str]
    status: str
