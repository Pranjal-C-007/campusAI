from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Float
from sqlalchemy.orm import relationship
from app.database.connection import Base


class MaintenanceAsset(Base):
    __tablename__ = "maintenance_assets"

    id = Column(Integer, primary_key=True, index=True)
    asset_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(150), nullable=False)
    category = Column(String(50), nullable=False)  # HVAC, PROJECTOR, COMPUTER, LAB_EQUIPMENT, PRINTER, ELECTRICAL, PLUMBING, FURNITURE, OTHER
    building = Column(String(100), nullable=False)
    room_number = Column(String(50), nullable=False)
    department = Column(String(100), nullable=False)
    condition = Column(String(30), default="GOOD", nullable=False)  # EXCELLENT, GOOD, FAIR, POOR, CRITICAL
    install_date = Column(String(20), nullable=True)
    last_serviced_date = Column(String(20), nullable=True)
    next_maintenance_date = Column(String(20), nullable=True)
    qr_data = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    complaints = relationship("MaintenanceComplaint", back_populates="asset", cascade="all, delete-orphan")
    logs = relationship("MaintenanceLog", back_populates="asset", cascade="all, delete-orphan")


class MaintenanceComplaint(Base):
    __tablename__ = "maintenance_complaints"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(String(50), unique=True, index=True, nullable=False)
    asset_id = Column(String(50), ForeignKey("maintenance_assets.asset_id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    reporter_name = Column(String(150), nullable=False)
    reporter_role = Column(String(50), default="STUDENT", nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=False)
    priority = Column(String(20), default="MEDIUM", nullable=False)  # LOW, MEDIUM, HIGH, CRITICAL
    status = Column(String(30), default="SUBMITTED", nullable=False)  # SUBMITTED, ASSIGNED, IN_PROGRESS, ON_HOLD, RESOLVED, CLOSED
    assigned_to = Column(String(150), nullable=True)
    image_url = Column(String(500), nullable=True)
    repair_notes = Column(Text, nullable=True)
    resolution_details = Column(Text, nullable=True)
    downtime_hours = Column(Float, default=0.0)
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    asset = relationship("MaintenanceAsset", back_populates="complaints")
    status_history = relationship("MaintenanceStatusHistory", back_populates="complaint", cascade="all, delete-orphan", order_by="MaintenanceStatusHistory.created_at.desc()")


class MaintenanceStatusHistory(Base):
    __tablename__ = "maintenance_status_history"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(Integer, ForeignKey("maintenance_complaints.id"), nullable=False)
    previous_status = Column(String(30), nullable=False)
    new_status = Column(String(30), nullable=False)
    changed_by = Column(String(150), nullable=False)
    note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    complaint = relationship("MaintenanceComplaint", back_populates="status_history")


class MaintenanceLog(Base):
    __tablename__ = "maintenance_logs"

    id = Column(Integer, primary_key=True, index=True)
    asset_id = Column(String(50), ForeignKey("maintenance_assets.asset_id"), nullable=False)
    service_type = Column(String(50), default="PREVENTIVE", nullable=False)  # PREVENTIVE, INSPECTION, CORRECTIVE, CALIBRATION
    technician = Column(String(150), nullable=False)
    findings = Column(Text, nullable=False)
    actions_taken = Column(Text, nullable=False)
    condition_after = Column(String(30), default="GOOD", nullable=False)
    serviced_at = Column(DateTime, default=datetime.utcnow)
    next_scheduled_date = Column(String(20), nullable=True)

    asset = relationship("MaintenanceAsset", back_populates="logs")
