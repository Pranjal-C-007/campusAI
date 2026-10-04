from sqlalchemy import Column, Integer, String, Float, Boolean, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database.connection import Base


class CampusLocation(Base):
    __tablename__ = "campus_locations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    category = Column(String(50), nullable=False)  # GATE, BUILDING, CANTEEN, AUDITORIUM, SPORTS, PARKING, LIBRARY
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    description = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=True)
    building_id = Column(Integer, ForeignKey("buildings.id", ondelete="SET NULL"), nullable=True)

    building = relationship("Building")


class NavigationNode(Base):
    __tablename__ = "navigation_nodes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)  # e.g., "Main Gate", "Admin Block Entrance", "A-Wing Floor 2 Junction"
    node_type = Column(String(50), default="OUTDOOR")  # OUTDOOR, ENTRANCE, CORRIDOR, STAIRS, ELEVATOR, ROOM
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    floor_number = Column(Integer, default=0)
    building_id = Column(Integer, ForeignKey("buildings.id", ondelete="SET NULL"), nullable=True)
    room_id = Column(Integer, ForeignKey("rooms.id", ondelete="SET NULL"), nullable=True)

    building = relationship("Building")
    room = relationship("Room")


class NavigationEdge(Base):
    __tablename__ = "navigation_edges"

    id = Column(Integer, primary_key=True, index=True)
    start_node_id = Column(Integer, ForeignKey("navigation_nodes.id", ondelete="CASCADE"), nullable=False)
    end_node_id = Column(Integer, ForeignKey("navigation_nodes.id", ondelete="CASCADE"), nullable=False)
    distance_meters = Column(Float, nullable=False)  # e.g., 45.0 meters
    estimated_walking_seconds = Column(Integer, nullable=False)  # e.g., 35 seconds
    is_accessible = Column(Boolean, default=True)
    edge_type = Column(String(50), default="WALKWAY")  # WALKWAY, CORRIDOR, STAIRS, ELEVATOR

    start_node = relationship("NavigationNode", foreign_keys=[start_node_id])
    end_node = relationship("NavigationNode", foreign_keys=[end_node_id])
