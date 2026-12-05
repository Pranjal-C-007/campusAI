from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database.connection import Base


class LostItem(Base):
    __tablename__ = "lost_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False)  # Electronics, ID Card/Wallet, Books, Clothing, Keys, Accessories, Others
    color = Column(String(50), nullable=True)
    location = Column(String(150), nullable=False)
    date_lost = Column(String(50), nullable=True)
    time_lost = Column(String(50), nullable=True)
    image_url = Column(String(500), nullable=True)
    status = Column(String(30), default="OPEN")  # OPEN, MATCHED, RESOLVED, CANCELLED
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="lost_items")
    matches = relationship("LostFoundMatch", back_populates="lost_item", cascade="all, delete-orphan")


class FoundItem(Base):
    __tablename__ = "found_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False)
    color = Column(String(50), nullable=True)
    location = Column(String(150), nullable=False)
    date_found = Column(String(50), nullable=True)
    time_found = Column(String(50), nullable=True)
    image_url = Column(String(500), nullable=True)
    current_storage_location = Column(String(150), default="Campus Security Desk")
    status = Column(String(30), default="OPEN")  # OPEN, CLAIMED, RESOLVED
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="found_items")
    matches = relationship("LostFoundMatch", back_populates="found_item", cascade="all, delete-orphan")


class LostFoundMatch(Base):
    __tablename__ = "lost_found_matches"

    id = Column(Integer, primary_key=True, index=True)
    lost_item_id = Column(Integer, ForeignKey("lost_items.id", ondelete="CASCADE"), nullable=False)
    found_item_id = Column(Integer, ForeignKey("found_items.id", ondelete="CASCADE"), nullable=False)
    match_score = Column(Float, nullable=False)  # e.g., 87.5
    match_reasons = Column(Text, nullable=False)  # JSON or bullet string
    status = Column(String(30), default="POTENTIAL")  # POTENTIAL, CONFIRMED, DISMISSED
    created_at = Column(DateTime, default=datetime.utcnow)

    lost_item = relationship("LostItem", back_populates="matches")
    found_item = relationship("FoundItem", back_populates="matches")
