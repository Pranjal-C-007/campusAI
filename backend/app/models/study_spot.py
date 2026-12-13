from sqlalchemy import Column, Integer, String, Text, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.database.connection import Base


class StudySpot(Base):
    __tablename__ = "study_spots"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)  # e.g., Central Library 2nd Floor Silent Zone
    building_id = Column(Integer, ForeignKey("buildings.id", ondelete="SET NULL"), nullable=True)
    location_details = Column(String(150), nullable=False)  # e.g., Building B, Floor 2, Room 201
    capacity = Column(Integer, default=30)
    noise_level = Column(String(30), default="QUIET")  # SILENT, QUIET, MODERATE
    has_wifi = Column(Boolean, default=True)
    has_charging = Column(Boolean, default=True)
    has_computers = Column(Boolean, default=False)
    is_available = Column(Boolean, default=True)
    crowd_status = Column(String(30), default="LOW")  # LOW, MODERATE, BUSY, FULL
    best_for = Column(String(150), default="Individual Study & Research")  # Group discussion, coding, silent reading
    description = Column(Text, nullable=True)

    building = relationship("Building")
