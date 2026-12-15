from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class AssistantLink(BaseModel):
    label: str
    path: str


class AssistantMessageOut(BaseModel):
    id: int
    sender: str
    content: str
    links: List[AssistantLink] = []
    suggestions: List[str] = []
    created_at: datetime

    class Config:
        from_attributes = True


class AssistantConversationSummary(BaseModel):
    id: int
    title: str
    message_count: int = 0
    last_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AssistantConversationDetail(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[AssistantMessageOut] = []

    class Config:
        from_attributes = True


class AssistantConversationCreate(BaseModel):
    title: Optional[str] = "New Campus Conversation"


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[int] = None


class AssistantChatResponse(BaseModel):
    conversation_id: int
    conversation_title: str
    user_message: AssistantMessageOut
    assistant_message: AssistantMessageOut
