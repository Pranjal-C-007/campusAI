from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator

TargetType = Literal["USER", "COURSE", "DEPARTMENT", "ROLE", "ALL"]
NotificationChannelType = Literal["IN_APP", "EMAIL", "PUSH"]
NotificationPriority = Literal["LOW", "NORMAL", "IMPORTANT", "URGENT"]


class NotificationCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    message: str = Field(..., min_length=2, max_length=2000)
    notification_type: str = Field(default="ANNOUNCEMENT", max_length=50)
    priority: NotificationPriority = "NORMAL"
    target_type: TargetType = "USER"
    user_id: Optional[int] = None
    target_id: Optional[int] = None
    target_role: Optional[str] = Field(default=None, max_length=30)
    channels: List[NotificationChannelType] = Field(default_factory=lambda: ["IN_APP"])
    link_url: Optional[str] = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def validate_target_fields(self):
        if self.target_type == "USER" and self.user_id is None and self.target_id is None:
            raise ValueError("user_id (or target_id) is required when target_type is USER")
        if self.target_type in ("COURSE", "DEPARTMENT") and self.target_id is None:
            raise ValueError(f"target_id is required when target_type is {self.target_type}")
        if self.target_type == "ROLE" and not self.target_role:
            raise ValueError("target_role is required when target_type is ROLE")
        return self


class NotificationOut(BaseModel):
    id: int
    user_id: int
    sender_id: Optional[int] = None
    title: str
    message: str
    notification_type: str
    priority: str = "NORMAL"
    target_type: str = "USER"
    target_id: Optional[int] = None
    target_label: Optional[str] = None
    channel: str = "IN_APP"
    delivery_status: str = "DELIVERED"
    batch_id: Optional[str] = None
    link_url: Optional[str] = None
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationDispatchResult(BaseModel):
    batch_id: str
    recipient_count: int
    target_type: str
    target_label: str
    channels_dispatched: List[str]
    notifications: List[NotificationOut]


class NotificationUnreadCountOut(BaseModel):
    unread_count: int
