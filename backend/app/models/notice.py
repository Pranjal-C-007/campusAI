from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database.connection import Base


class Notice(Base):
    __tablename__ = "notices"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    publisher_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    target_audience = Column(String(100), default="ALL")  # ALL, STUDENTS, FACULTY, CS_DEPT, etc.
    priority = Column(String(20), default="NORMAL")  # NORMAL, IMPORTANT, URGENT
    attachment_url = Column(String(500), nullable=True)
    is_published = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    publisher = relationship("User")
    department = relationship("Department")
    summary = relationship("NoticeSummary", back_populates="notice", uselist=False, cascade="all, delete-orphan")


class NoticeSummary(Base):
    __tablename__ = "notice_summaries"

    id = Column(Integer, primary_key=True, index=True)
    notice_id = Column(Integer, ForeignKey("notices.id", ondelete="CASCADE"), unique=True, nullable=False)
    extracted_title = Column(String(200), nullable=True)
    summary = Column(Text, nullable=False)
    event_date = Column(String(100), nullable=True)
    event_time = Column(String(100), nullable=True)
    venue = Column(String(150), nullable=True)
    deadline = Column(String(100), nullable=True)
    target_audience = Column(String(100), nullable=True)
    required_action = Column(Text, nullable=True)
    raw_extracted_text = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    notice = relationship("Notice", back_populates="summary")
