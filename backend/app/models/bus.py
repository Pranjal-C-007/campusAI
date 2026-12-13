from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database.connection import Base


class Bus(Base):
    __tablename__ = "buses"

    id = Column(Integer, primary_key=True, index=True)
    bus_number = Column(String(50), unique=True, index=True, nullable=False)
    driver_name = Column(String(100), nullable=True)
    driver_phone = Column(String(30), nullable=True)
    capacity = Column(Integer, default=50)
    status = Column(String(30), default="ON_ROUTE")  # ON_ROUTE, SCHEDULED, AT_STAND, MAINTENANCE
    current_location_note = Column(String(150), default="Near Main Gate")

    routes = relationship("BusRoute", back_populates="bus")


class BusRoute(Base):
    __tablename__ = "bus_routes"

    id = Column(Integer, primary_key=True, index=True)
    bus_id = Column(Integer, ForeignKey("buses.id", ondelete="SET NULL"), nullable=True)
    route_name = Column(String(150), nullable=False)
    route_code = Column(String(30), unique=True, index=True, nullable=False)  # e.g., R-1, R-2
    start_point = Column(String(100), nullable=False)
    end_point = Column(String(100), nullable=False)
    morning_departure = Column(String(50), nullable=True)  # e.g., 07:30 AM
    evening_departure = Column(String(50), nullable=True)  # e.g., 05:15 PM
    description = Column(Text, nullable=True)

    bus = relationship("Bus", back_populates="routes")
    stops = relationship("BusStop", back_populates="route", order_by="BusStop.stop_order", cascade="all, delete-orphan")


class BusStop(Base):
    __tablename__ = "bus_stops"

    id = Column(Integer, primary_key=True, index=True)
    route_id = Column(Integer, ForeignKey("bus_routes.id", ondelete="CASCADE"), nullable=False)
    stop_name = Column(String(100), nullable=False)
    stop_order = Column(Integer, nullable=False)
    pickup_time = Column(String(50), nullable=True)  # e.g., 07:45 AM
    drop_time = Column(String(50), nullable=True)    # e.g., 05:40 PM
    landmark = Column(String(150), nullable=True)

    route = relationship("BusRoute", back_populates="stops")
