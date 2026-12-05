import json
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth.deps import get_current_user
from app.database.connection import get_db
from app.models.assistant import AssistantConversation, AssistantMessage
from app.models.user import User
from app.schemas.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantConversationCreate,
    AssistantConversationDetail,
    AssistantConversationSummary,
)
from app.services.ai_assistant import generate_assistant_reply

router = APIRouter(prefix="/assistant", tags=["Campus AI Assistant"])


def _serialize_message(msg: AssistantMessage) -> dict:
    links = []
    suggestions = []
    if msg.links_json:
        try:
            links = json.loads(msg.links_json)
        except Exception:
            links = []
    if msg.suggestions_json:
        try:
            suggestions = json.loads(msg.suggestions_json)
        except Exception:
            suggestions = []
    return {
        "id": msg.id,
        "sender": msg.sender,
        "content": msg.content,
        "links": links,
        "suggestions": suggestions,
        "created_at": msg.created_at,
    }


@router.get("/conversations", response_model=List[AssistantConversationSummary])
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convs = (
        db.query(AssistantConversation)
        .options(joinedload(AssistantConversation.messages))
        .filter(AssistantConversation.user_id == current_user.id)
        .order_by(AssistantConversation.updated_at.desc())
        .all()
    )
    results = []
    for c in convs:
        msgs = c.messages or []
        results.append(
            {
                "id": c.id,
                "title": c.title,
                "message_count": len(msgs),
                "last_message": msgs[-1].content[:100] if msgs else None,
                "created_at": c.created_at,
                "updated_at": c.updated_at,
            }
        )
    return results


@router.post("/conversations", response_model=AssistantConversationDetail, status_code=status.HTTP_201_CREATED)
def create_conversation(
    req: AssistantConversationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = AssistantConversation(
        user_id=current_user.id,
        title=(req.title or "New Campus Conversation").strip()[:180],
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return {
        "id": conv.id,
        "title": conv.title,
        "created_at": conv.created_at,
        "updated_at": conv.updated_at,
        "messages": [],
    }


@router.get("/conversations/{conversation_id}", response_model=AssistantConversationDetail)
def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = (
        db.query(AssistantConversation)
        .options(joinedload(AssistantConversation.messages))
        .filter(
            AssistantConversation.id == conversation_id,
            AssistantConversation.user_id == current_user.id,
        )
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    return {
        "id": conv.id,
        "title": conv.title,
        "created_at": conv.created_at,
        "updated_at": conv.updated_at,
        "messages": [_serialize_message(m) for m in conv.messages],
    }


@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = (
        db.query(AssistantConversation)
        .filter(
            AssistantConversation.id == conversation_id,
            AssistantConversation.user_id == current_user.id,
        )
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    db.delete(conv)
    db.commit()
    return {"message": "Conversation deleted."}


@router.post("/chat", response_model=AssistantChatResponse)
def chat_with_assistant(
    req: AssistantChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    msg_text = req.message.strip()
    if not msg_text:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    if req.conversation_id:
        conv = (
            db.query(AssistantConversation)
            .filter(
                AssistantConversation.id == req.conversation_id,
                AssistantConversation.user_id == current_user.id,
            )
            .first()
        )
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found")
        if conv.title == "New Campus Conversation":
            conv.title = msg_text[:60] + ("..." if len(msg_text) > 60 else "")
    else:
        conv = AssistantConversation(
            user_id=current_user.id,
            title=msg_text[:60] + ("..." if len(msg_text) > 60 else ""),
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)

    user_msg = AssistantMessage(
        conversation_id=conv.id,
        sender="USER",
        content=msg_text,
    )
    db.add(user_msg)

    reply = generate_assistant_reply(db=db, user=current_user, query=msg_text)
    assistant_msg = AssistantMessage(
        conversation_id=conv.id,
        sender="ASSISTANT",
        content=reply["content"],
        links_json=json.dumps(reply.get("links", [])),
        suggestions_json=json.dumps(reply.get("suggestions", [])),
    )
    db.add(assistant_msg)
    conv.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return {
        "conversation_id": conv.id,
        "conversation_title": conv.title,
        "user_message": _serialize_message(user_msg),
        "assistant_message": _serialize_message(assistant_msg),
    }
