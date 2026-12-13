from datetime import datetime, time
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Time
from sqlalchemy.orm import relationship
from app.database.connection import Base


class Building(Base):
    __tablename__ = "buildings"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, index=True, nullable=False)
    code = Column(String(20), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    total_floors = Column(Integer, default=4)
    latitude = Column(String(50), nullable=True)
    longitude = Column(String(50), nullable=True)

    floors = relationship("Floor", back_populates="building", cascade="all, delete-orphan")
    rooms = relationship("Room", back_populates="building")


class Floor(Base):
    __tablename__ = "floors"

    id = Column(Integer, primary_key=True, index=True)
    building_id = Column(Integer, ForeignKey("buildings.id", ondelete="CASCADE"), nullable=False)
    floor_number = Column(Integer, nullable=False)  # 0 for Ground, 1 for 1st, etc.
    name = Column(String(50), nullable=False)  # Ground Floor, First Floor

    building = relationship("Building", back_populates="floors")
    rooms = relationship("Room", back_populates="floor", cascade="all, delete-orphan")


class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)
    room_number = Column(String(50), index=True, nullable=False)  # e.g., A-204
    name = Column(String(100), nullable=True)  # e.g., AI Research Lab, Lecture Hall 1
    building_id = Column(Integer, ForeignKey("buildings.id", ondelete="CASCADE"), nullable=False)
    floor_id = Column(Integer, ForeignKey("floors.id", ondelete="CASCADE"), nullable=False)
    room_type = Column(String(50), default="Classroom")  # Classroom, Lab, Seminar Hall, Auditorium, Conference
    capacity = Column(Integer, default=60)
    has_projector = Column(Boolean, default=True)
    has_ac = Column(Boolean, default=True)
    has_computers = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)

    building = relationship("Building", back_populates="rooms")
    floor = relationship("Floor", back_populates="rooms")
    schedules = relationship("RoomSchedule", back_populates="room", cascade="all, delete-orphan")
    reservations = relationship("RoomReservation", back_populates="room", cascade="all, delete-orphan")


class RoomSchedule(Base):
    __tablename__ = "room_schedules"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False)
    day_of_week = Column(Integer, nullable=False)  # 0=Monday, 6=Sunday
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    subject = Column(String(150), nullable=False)
    faculty_name = Column(String(150), nullable=True)
    batch = Column(String(50), nullable=True)

    room = relationship("Room", back_populates="schedules")


class RoomReservation(Base):
    __tablename__ = "room_reservations"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(Integer, ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    purpose = Column(String(200), nullable=False)
    start_datetime = Column(DateTime, nullable=False)
    end_datetime = Column(DateTime, nullable=False)
    status = Column(String(30), default="APPROVED")  # PENDING, APPROVED, REJECTED, CANCELLED
    created_at = Column(DateTime, default=datetime.utcnow)

    room = relationship("Room", back_populates="reservations")
    user = relationship("User")
