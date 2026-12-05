from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field

TEAM_CATEGORIES = [
    "Hackathon",
    "Academic Project",
    "Research",
    "Startup / Product",
    "Competition",
]


class TeamRequirementCreate(BaseModel):
    required_skills: str = Field(..., min_length=2, max_length=300)
    preferred_experience: Optional[str] = "Intermediate"
    preferred_department: Optional[str] = None
    target_semester: Optional[int] = Field(None, ge=1, le=8)
    team_size: Optional[int] = Field(4, ge=2, le=15)
    spots_available: Optional[int] = Field(None, ge=1, le=14)


class TeamRequirementOut(BaseModel):
    id: int
    required_skills: str
    preferred_experience: str
    preferred_department: Optional[str] = None
    target_semester: Optional[int] = None
    team_size: int = 4
    spots_available: int

    class Config:
        from_attributes = True


class TeamMemberOut(BaseModel):
    id: int
    user_id: int
    user_name: Optional[str] = None
    department_name: Optional[str] = None
    semester: Optional[int] = None
    skills: List[str] = []
    role_in_team: str
    application_message: Optional[str] = None
    status: str
    joined_at: datetime

    class Config:
        from_attributes = True


class TeamCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    description: str = Field(..., min_length=10)
    category: Optional[str] = "Academic Project"
    department_id: Optional[int] = None
    event_id: Optional[int] = None
    application_deadline: Optional[datetime] = None
    requirement: TeamRequirementCreate


class TeamUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=150)
    description: Optional[str] = Field(None, min_length=10)
    category: Optional[str] = None
    status: Optional[str] = None  # OPEN, FULL, COMPLETED, CLOSED
    application_deadline: Optional[datetime] = None
    required_skills: Optional[str] = None
    team_size: Optional[int] = Field(None, ge=2, le=15)


class TeamJoinRequest(BaseModel):
    role: Optional[str] = "Project Contributor"
    message: Optional[str] = None


class TeamRequestDecision(BaseModel):
    action: str  # ACCEPT or REJECT


class TeamOut(BaseModel):
    id: int
    title: str
    description: str
    category: str = "Academic Project"
    creator_id: int
    creator_name: Optional[str] = None
    department_id: Optional[int] = None
    department_name: Optional[str] = None
    event_id: Optional[int] = None
    event_title: Optional[str] = None
    application_deadline: Optional[datetime] = None
    status: str
    team_size: int = 4
    accepted_count: int = 1
    spots_remaining: int = 3
    pending_count: int = 0
    my_membership_status: Optional[str] = None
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
    academic_year: Optional[str] = None
    skills: List[str] = []
    matched_skills: List[str] = []
    shared_interests: List[str] = []
    interests: Optional[str] = None
    project_experience: Optional[str] = None
    availability: Optional[str] = None
    department_compatible: bool = False
    match_reasons: List[str] = []
