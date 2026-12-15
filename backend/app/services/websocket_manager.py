import asyncio
import logging
from typing import Any, Dict, Iterable, Set
from fastapi import WebSocket

logger = logging.getLogger("campuspilot.ws")


class WebSocketConnectionManager:
    """Manages per-user WebSocket connections for realtime in-app notifications."""

    def __init__(self) -> None:
        self._connections: Dict[int, Set[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, user_id: int, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self._connections.setdefault(user_id, set()).add(websocket)
        logger.info("WebSocket connected for user_id=%s", user_id)

    async def disconnect(self, user_id: int, websocket: WebSocket) -> None:
        async with self._lock:
            sockets = self._connections.get(user_id)
            if sockets and websocket in sockets:
                sockets.remove(websocket)
                if not sockets:
                    self._connections.pop(user_id, None)
        logger.info("WebSocket disconnected for user_id=%s", user_id)

    async def send_to_user(self, user_id: int, payload: Dict[str, Any]) -> int:
        async with self._lock:
            sockets = list(self._connections.get(user_id, set()))

        delivered = 0
        stale: list[WebSocket] = []
        for ws in sockets:
            try:
                await ws.send_json(payload)
                delivered += 1
            except Exception:
                stale.append(ws)

        if stale:
            async with self._lock:
                user_sockets = self._connections.get(user_id)
                if user_sockets:
                    for ws in stale:
                        user_sockets.discard(ws)
                    if not user_sockets:
                        self._connections.pop(user_id, None)
        return delivered

    async def send_to_users(self, user_ids: Iterable[int], payload_by_user: Dict[int, Dict[str, Any]]) -> int:
        total = 0
        for uid in user_ids:
            if uid in payload_by_user:
                total += await self.send_to_user(uid, payload_by_user[uid])
        return total

    def active_connection_count(self) -> int:
        return sum(len(sockets) for sockets in self._connections.values())


ws_manager = WebSocketConnectionManager()
