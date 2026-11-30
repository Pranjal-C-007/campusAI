from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Float
from sqlalchemy.orm import relationship
from app.database.connection import Base


class CampusAsset(Base):
    __tablename__ = "campus_assets"

    id = Column(Integer, primary_key=True, index=True)
    asset_code = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(150), nullable=False)
    category = Column(String(60), nullable=False)  # AC, Projector, Computer, Laboratory Equipment, Fans, Electrical, Network, Furniture
    department = Column(String(100), nullable=False)
    location = Column(String(200), nullable=False)
    condition = Column(String(40), default="GOOD", nullable=False)  # EXCELLENT, GOOD, FAIR, NEEDS_REPAIR, CRITICAL
    status = Column(String(40), default="OPERATIONAL", nullable=False)  # OPERATIONAL, UNDER_MAINTENANCE, OUT_OF_SERVICE
    qr_token = Column(String(120), unique=True, index=True, nullable=False)
    serial_number = Column(String(100), nullable=True)
    manufacturer = Column(String(100), nullable=True)
    purchase_date = Column(String(30), nullable=True)
    last_serviced_at = Column(DateTime, nullable=True)
    next_maintenance_due = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    created_by = relationship("User", foreign_keys=[created_by_id])
    complaints = relationship("MaintenanceComplaint", back_populates="asset", cascade="all, delete-orphan")
    history_logs = relationship("MaintenanceHistory", back_populates="asset", cascade="all, delete-orphan")
    preventive_schedules = relationship("PreventiveMaintenance", back_populates="asset", cascade="all, delete-orphan")


class MaintenanceComplaint(Base):
    __tablename__ = "maintenance_complaints"

    id = Column(Integer, primary_key=True, index=True)
    ticket_code = Column(String(40), unique=True, index=True, nullable=False)
    asset_id = Column(Integer, ForeignKey("campus_assets.id", ondelete="SET NULL"), nullable=True)
    reported_by_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    assigned_to_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(60), nullable=False)
    priority = Column(String(20), default="MEDIUM", nullable=False)  # LOW, MEDIUM, HIGH
    status = Column(String(30), default="OPEN", nullable=False)  # OPEN, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED
    location_snapshot = Column(String(200), nullable=True)
    image_url = Column(String(500), nullable=True)

    # AI Triage Metadata
    ai_suggested_category = Column(String(60), nullable=True)
    ai_recommended_priority = Column(String(20), nullable=True)
    ai_confidence = Column(Float, nullable=True)
    ai_suggested_actions = Column(Text, nullable=True)  # JSON array string
    ai_repeated_issue = Column(Boolean, default=False)
    ai_repeat_count = Column(Integer, default=0)
    ai_analysis_summary = Column(Text, nullable=True)

    resolution_notes = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    asset = relationship("CampusAsset", back_populates="complaints")
    reporter = relationship("User", foreign_keys=[reported_by_id])
    assignee = relationship("User", foreign_keys=[assigned_to_id])
    history_logs = relationship("MaintenanceHistory", back_populates="complaint", cascade="all, delete-orphan")


class MaintenanceHistory(Base):
    __tablename__ = "maintenance_history"

    id = Column(Integer, primary_key=True, index=True)
    asset_id = Column(Integer, ForeignKey("campus_assets.id", ondelete="CASCADE"), nullable=True)
    complaint_id = Column(Integer, ForeignKey("maintenance_complaints.id", ondelete="CASCADE"), nullable=True)
    performed_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    event_type = Column(String(50), nullable=False)
    summary = Column(String(255), nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    asset = relationship("CampusAsset", back_populates="history_logs")
    complaint = relationship("MaintenanceComplaint", back_populates="history_logs")
    performed_by = relationship("User", foreign_keys=[performed_by_id])


class PreventiveMaintenance(Base):
    __tablename__ = "preventive_maintenance"

    id = Column(Integer, primary_key=True, index=True)
    asset_id = Column(Integer, ForeignKey("campus_assets.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(180), nullable=False)
    maintenance_type = Column(String(60), default="PREVENTIVE", nullable=False)  # PREVENTIVE, INSPECTION, CALIBRATION
    scheduled_date = Column(DateTime, nullable=False)
    assigned_to_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(30), default="UPCOMING", nullable=False)  # UPCOMING, DUE, OVERDUE, COMPLETED
    notes = Column(Text, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    asset = relationship("CampusAsset", back_populates="preventive_schedules")
    assignee = relationship("User", foreign_keys=[assigned_to_id])
