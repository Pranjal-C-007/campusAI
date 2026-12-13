import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Dict, List, Optional
from app.config import settings
from app.services.websocket_manager import ws_manager

logger = logging.getLogger("campuspilot.channels")


@dataclass
class NotificationPayload:
    notification_id: int
    recipient_id: int
    recipient_email: str
    recipient_name: str
    title: str
    message: str
    notification_type: str
    priority: str
    target_type: str
    target_label: Optional[str]
    link_url: Optional[str]
    created_at_iso: str
    is_read: bool = False


class BaseNotificationChannel(ABC):
    """Extensible interface for notification delivery channels (in-app, email, push)."""

    channel_name: str

    @abstractmethod
    async def send(self, payload: NotificationPayload) -> bool:
        """Deliver a single notification payload. Return True on success/accepted."""


class InAppWebSocketChannel(BaseNotificationChannel):
    channel_name = "IN_APP"

    async def send(self, payload: NotificationPayload) -> bool:
        ws_event = {
            "event": "notification:new",
            "data": {
                "id": payload.notification_id,
                "user_id": payload.recipient_id,
                "title": payload.title,
                "message": payload.message,
                "notification_type": payload.notification_type,
                "priority": payload.priority,
                "target_type": payload.target_type,
                "target_label": payload.target_label,
                "link_url": payload.link_url,
                "is_read": payload.is_read,
                "created_at": payload.created_at_iso,
            },
        }
        await ws_manager.send_to_user(payload.recipient_id, ws_event)
        return True


class EmailNotificationChannel(BaseNotificationChannel):
    """Future-ready SMTP/provider adapter; safe no-op stub when disabled."""

    channel_name = "EMAIL"

    async def send(self, payload: NotificationPayload) -> bool:
        if not settings.EMAIL_NOTIFICATIONS_ENABLED or not settings.SMTP_HOST:
            logger.debug(
                "EMAIL channel skipped (disabled/unconfigured) for recipient=%s notif=%s",
                payload.recipient_email,
                payload.notification_id,
            )
            return False
        # Placeholder for SMTP / SendGrid / Mailtrap integration
        logger.info("Dispatching email notification=%s to=%s", payload.notification_id, payload.recipient_email)
        return True


class PushNotificationChannel(BaseNotificationChannel):
    """Future-ready Web Push / FCM adapter; safe no-op stub when disabled."""

    channel_name = "PUSH"

    async def send(self, payload: NotificationPayload) -> bool:
        if not settings.PUSH_NOTIFICATIONS_ENABLED:
            logger.debug(
                "PUSH channel skipped (disabled) for recipient_id=%s notif=%s",
                payload.recipient_id,
                payload.notification_id,
            )
            return False
        logger.info("Dispatching push notification=%s to user_id=%s", payload.notification_id, payload.recipient_id)
        return True


class NotificationChannelDispatcher:
    def __init__(self) -> None:
        self._channels: Dict[str, BaseNotificationChannel] = {
            "IN_APP": InAppWebSocketChannel(),
            "EMAIL": EmailNotificationChannel(),
            "PUSH": PushNotificationChannel(),
        }

    def register_channel(self, channel: BaseNotificationChannel) -> None:
        self._channels[channel.channel_name] = channel

    async def dispatch(self, channels: List[str], payloads: List[NotificationPayload]) -> List[str]:
        dispatched: List[str] = []
        for ch_name in channels:
            adapter = self._channels.get(ch_name)
            if not adapter:
                continue
            dispatched.append(ch_name)
            for payload in payloads:
                try:
                    await adapter.send(payload)
                except Exception as exc:
                    logger.warning("Channel %s failed for notif=%s: %s", ch_name, payload.notification_id, exc)
        return dispatched


channel_dispatcher = NotificationChannelDispatcher()
