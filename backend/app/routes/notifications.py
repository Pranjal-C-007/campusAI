from typing import List
from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect, status
from sqlalchemy.orm import Session

from app.auth.deps import get_current_user, require_role
from app.auth.security import decode_access_token
from app.controllers import notification_controller
from app.database.connection import SessionLocal, get_db
from app.models.user import User
from app.schemas.notification import (
    NotificationCreate,
    NotificationDispatchResult,
    NotificationOut,
    NotificationUnreadCountOut,
)
from app.services.websocket_manager import ws_manager

router = APIRouter(prefix="/notifications", tags=["Smart Notifications"])


@router.get("", response_model=List[NotificationOut])
def get_user_notifications(
    unread_only: bool = Query(default=False),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return notification_controller.list_notifications(current_user, db, unread_only, limit, offset)


@router.get("/unread-count", response_model=NotificationUnreadCountOut)
def get_unread_notification_count(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return notification_controller.get_unread_count(current_user, db)


@router.get("/targets")
def get_notification_targets(
    current_user: User = Depends(require_role(["FACULTY", "ADMIN"])),
    db: Session = Depends(get_db),
):
    return notification_controller.list_targets(db)


@router.post("", response_model=NotificationDispatchResult, status_code=status.HTTP_201_CREATED)
async def create_notification(
    req: NotificationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await notification_controller.create_notification(req, current_user, db)


@router.put("/read-all")
async def mark_all_as_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await notification_controller.mark_all_as_read(current_user, db)


@router.put("/{notification_id}/read")
async def mark_as_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await notification_controller.mark_as_read(notification_id, current_user, db)


@router.delete("/{notification_id}")
async def delete_notification(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await notification_controller.delete_notification(notification_id, current_user, db)


@router.delete("")
async def clear_read_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return await notification_controller.clear_read(current_user, db)


@router.websocket("/ws")
async def notifications_websocket(websocket: WebSocket):
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    payload = decode_access_token(token)
    if not payload:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    raw_uid = payload.get("sub") or payload.get("user_id")
    if not raw_uid:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    user_id = int(raw_uid)
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    finally:
        db.close()

    if not user:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await ws_manager.connect(user_id, websocket)
    try:
        await websocket.send_json({"event": "connected", "user_id": user_id})
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"event": "pong"})
    except WebSocketDisconnect:
        await ws_manager.disconnect(user_id, websocket)
    except Exception:
        await ws_manager.disconnect(user_id, websocket)
