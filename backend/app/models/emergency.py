from sqlalchemy import Column, Integer, String, Boolean, Text
from app.database.connection import Base


class EmergencyContact(Base):
    __tablename__ = "emergency_contacts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    role_title = Column(String(100), nullable=False)  # e.g., Chief Medical Officer, Campus Security Head
    phone_number = Column(String(30), nullable=False)
    alternate_phone = Column(String(30), nullable=True)
    category = Column(String(50), nullable=False)  # MEDICAL, SECURITY, FIRE, WOMEN_SAFETY, COUNSELOR
    location_on_campus = Column(String(150), default="Main Security Office, Gate 1")
    is_active = Column(Boolean, default=True)
    is_24_7 = Column(Boolean, default=True)
    description = Column(Text, nullable=True)
