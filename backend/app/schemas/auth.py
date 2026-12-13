from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: int
    full_name: str
    email: str


class TokenData(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None
    role: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: str = "STUDENT"  # STUDENT, FACULTY, ADMIN
    phone: Optional[str] = None
    department_code: Optional[str] = None
    roll_number: Optional[str] = None  # For students
    semester: Optional[int] = 1        # For students
    designation: Optional[str] = None  # For faculty
