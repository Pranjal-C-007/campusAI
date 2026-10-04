from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class TeamRequirementCreate(BaseModel):
    required_skills: str  # e.g., "Python, Machine Learning, React"
    preferred_experience: Optional[str] = "Intermediate"
    preferred_department: Optional[str] = None
    target_semester: Optional[int] = None
    spots_available: Optional[int] = 3


class TeamRequirementOut(BaseModel):
    id: int
    required_skills: str
    preferred_experience: str
    preferred_department: Optional[str] = None
    target_semester: Optional[int] = None
    spots_available: int

    class Config:
        from_attributes = True


class TeamMemberOut(BaseModel):
    id: int
    user_id: int
    user_name: Optional[str] = None
    role_in_team: str
    status: str
    joined_at: datetime

    class Config:
        from_attributes = True


class TeamCreate(BaseModel):
    title: str
    description: str
    department_id: Optional[int] = None
    requirement: TeamRequirementCreate


class TeamOut(BaseModel):
    id: int
    title: str
    description: str
    creator_id: int
    creator_name: Optional[str] = None
    status: str
    created_at: datetime
    requirements: Optional[TeamRequirementOut] = None
    members: List[TeamMemberOut] = []

    class Config:
        from_attributes = True


class TeammateRecommendation(BaseModel):
    user_id: int
    full_name: str
    email: str
    department: Optional[str] = None
    semester: Optional[int] = None
    cgpa: Optional[float] = None
    matched_skills: List[str]
    compatibility_score: float  # e.g. 88.5%
    reason: str
