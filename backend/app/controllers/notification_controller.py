from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.user import User
from app.schemas.notification import NotificationCreate
from app.services import notification_service


async def create_notification(req: NotificationCreate, current_user: User, db: Session):
    is_privileged = current_user.role in ("FACULTY", "ADMIN")
    if not is_privileged:
        target_uid = req.user_id if req.user_id is not None else req.target_id
        if req.target_type != "USER" or target_uid != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only Faculty or Admin can send notifications to other users or groups.",
            )
    return await notification_service.create_and_dispatch_notifications(db, req, sender=current_user)


def list_notifications(current_user: User, db: Session, unread_only: bool, limit: int, offset: int):
    return notification_service.list_user_notifications(
        db=db,
        user_id=current_user.id,
        unread_only=unread_only,
        limit=limit,
        offset=offset,
    )


def get_unread_count(current_user: User, db: Session):
    return {"unread_count": notification_service.get_unread_count(db, current_user.id)}


async def mark_as_read(notification_id: int, current_user: User, db: Session):
    notif = await notification_service.mark_notification_read(db, current_user.id, notification_id)
    return {"message": "Notification marked as read", "id": notif.id}


async def mark_all_as_read(current_user: User, db: Session):
    count = await notification_service.mark_all_notifications_read(db, current_user.id)
    return {"message": "All notifications marked as read", "updated_count": count}


async def delete_notification(notification_id: int, current_user: User, db: Session):
    await notification_service.delete_user_notification(db, current_user.id, notification_id)
    return {"message": "Notification deleted", "id": notification_id}


async def clear_read(current_user: User, db: Session):
    count = await notification_service.clear_read_notifications(db, current_user.id)
    return {"message": "Read notifications cleared", "deleted_count": count}


def list_targets(db: Session):
    return notification_service.get_notification_targets(db)
