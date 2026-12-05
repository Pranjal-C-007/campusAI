from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database.connection import Base


class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(60), default="Academic Project")  # Hackathon, Academic Project, Research, Startup, Competition
    creator_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    event_id = Column(Integer, ForeignKey("events.id", ondelete="SET NULL"), nullable=True)
    application_deadline = Column(DateTime, nullable=True)
    status = Column(String(30), default="OPEN")  # OPEN, FULL, COMPLETED, CLOSED
    created_at = Column(DateTime, default=datetime.utcnow)

    creator = relationship("User")
    department = relationship("Department")
    event = relationship("Event")
    requirements = relationship("TeamRequirement", back_populates="team", uselist=False, cascade="all, delete-orphan")
    members = relationship("TeamMember", back_populates="team", cascade="all, delete-orphan")


class TeamRequirement(Base):
    __tablename__ = "team_requirements"

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("teams.id", ondelete="CASCADE"), unique=True, nullable=False)
    required_skills = Column(String(300), nullable=False)
    preferred_experience = Column(String(100), default="Beginner to Intermediate")
    preferred_department = Column(String(100), nullable=True)
    target_semester = Column(Integer, nullable=True)
    team_size = Column(Integer, default=4)
    spots_available = Column(Integer, default=3)

    team = relationship("Team", back_populates="requirements")


class TeamMember(Base):
    __tablename__ = "team_members"
    __table_args__ = (UniqueConstraint("team_id", "user_id", name="uq_team_user_membership"),)

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("teams.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role_in_team = Column(String(100), default="Member")
    application_message = Column(Text, nullable=True)
    status = Column(String(30), default="PENDING")  # PENDING, ACCEPTED, REJECTED
    joined_at = Column(DateTime, default=datetime.utcnow)

    team = relationship("Team", back_populates="members")
    user = relationship("User")
