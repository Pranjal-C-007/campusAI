from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database.connection import Base


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), default="ANNOUNCEMENT")  # ANNOUNCEMENT, NOTICE, DEADLINE, COURSE_UPDATE, EVENT, ROOM_CHANGE, BUS_UPDATE, LOST_FOUND_MATCH, TEAM_MATCH, EMERGENCY
    priority = Column(String(20), default="NORMAL")  # LOW, NORMAL, IMPORTANT, URGENT
    target_type = Column(String(30), default="USER")  # USER, COURSE, DEPARTMENT, ROLE, ALL
    target_id = Column(Integer, nullable=True)
    target_label = Column(String(100), nullable=True)
    channel = Column(String(30), default="IN_APP")  # IN_APP, EMAIL, PUSH
    delivery_status = Column(String(30), default="DELIVERED")  # PENDING, DELIVERED, FAILED
    batch_id = Column(String(64), nullable=True, index=True)
    link_url = Column(String(255), nullable=True)
    is_read = Column(Boolean, default=False, index=True)
    read_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", foreign_keys=[user_id], back_populates="notifications")
    sender = relationship("User", foreign_keys=[sender_id])
