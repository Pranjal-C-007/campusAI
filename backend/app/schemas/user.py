from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


class DepartmentBase(BaseModel):
    code: str
    name: str
    description: Optional[str] = None


class DepartmentOut(DepartmentBase):
    id: int

    class Config:
        from_attributes = True


class SkillOut(BaseModel):
    id: int
    name: str
    category: Optional[str] = None

    class Config:
        from_attributes = True


class StudentSkillOut(BaseModel):
    id: int
    skill: SkillOut
    proficiency_level: str

    class Config:
        from_attributes = True


class StudentProfileOut(BaseModel):
    id: int
    roll_number: Optional[str] = None
    semester: Optional[int] = 1
    cgpa: Optional[float] = None
    bio: Optional[str] = None
    interests: Optional[str] = None
    project_experience: Optional[str] = None
    availability: Optional[str] = "Flexible"
    skills: List[StudentSkillOut] = []

    class Config:
        from_attributes = True


class FacultyProfileOut(BaseModel):
    id: int
    designation: Optional[str] = None
    cabin_location: Optional[str] = None
    office_hours: Optional[str] = None

    class Config:
        from_attributes = True


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    department: Optional[DepartmentOut] = None
    student_profile: Optional[StudentProfileOut] = None
    faculty_profile: Optional[FacultyProfileOut] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    department_id: Optional[int] = None
    semester: Optional[int] = None
    bio: Optional[str] = None
    interests: Optional[str] = None
    project_experience: Optional[str] = None
    availability: Optional[str] = None
    cabin_location: Optional[str] = None
    office_hours: Optional[str] = None
    skills: Optional[List[str]] = None
