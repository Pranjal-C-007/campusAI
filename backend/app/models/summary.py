from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database.connection import Base


class DocumentSummary(Base):
    __tablename__ = "document_summaries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    source_type = Column(String(20), nullable=False)  # NOTICE, PDF, TEXT
    notice_id = Column(Integer, ForeignKey("notices.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(250), nullable=False)
    original_text = Column(Text, nullable=False)
    file_name = Column(String(255), nullable=True)
    file_url = Column(String(500), nullable=True)
    length = Column(String(20), default="medium")  # short, medium, detailed
    summary_text = Column(Text, nullable=False)
    key_points_json = Column(Text, nullable=True)
    important_dates = Column(String(300), nullable=True)
    deadline = Column(String(150), nullable=True)
    event_name = Column(String(200), nullable=True)
    venue = Column(String(200), nullable=True)
    eligibility = Column(String(250), nullable=True)
    required_action = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User")
    notice = relationship("Notice")
