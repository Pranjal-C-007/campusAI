from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.user import User, StudentProfile, FacultyProfile, Department
from app.schemas.auth import LoginRequest, RegisterRequest, Token
from app.schemas.user import UserOut
from app.auth.security import verify_password, get_password_hash, create_access_token
from app.auth.deps import get_current_user
from app.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=Token)
def register_user(req: RegisterRequest, db: Session = Depends(get_db)):
    # 1. Check existing user
    existing = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists."
        )

    # 2. Find department if code provided
    dept_id = None
    if req.department_code:
        dept = db.query(Department).filter(Department.code == req.department_code.upper()).first()
        if dept:
            dept_id = dept.id

    # 3. Create user
    user = User(
        email=req.email.lower().strip(),
        hashed_password=get_password_hash(req.password),
        full_name=req.full_name.strip(),
        role=req.role.upper() if req.role else "STUDENT",
        phone=req.phone,
        department_id=dept_id,
        avatar_url=f"https://api.dicebear.com/7.x/initials/svg?seed={req.full_name}"
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # 4. Attach profile based on role
    if user.role == "STUDENT":
        sp = StudentProfile(
            user_id=user.id,
            department_id=dept_id,
            roll_number=req.roll_number,
            semester=req.semester or 1,
            availability="Flexible"
        )
        db.add(sp)
    elif user.role == "FACULTY":
        fp = FacultyProfile(
            user_id=user.id,
            department_id=dept_id,
            designation=req.designation or "Assistant Professor"
        )
        db.add(fp)

    db.commit()

    # 5. Generate token
    token = create_access_token(data={"sub": str(user.id), "user_id": user.id, "email": user.email, "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email
    }


@router.post("/login", response_model=Token)
def login_user(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password. Please try again."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your account has been deactivated. Please contact the campus admin."
        )

    token = create_access_token(data={"sub": str(user.id), "user_id": user.id, "email": user.email, "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email
    }


@router.post("/logout")
def logout_user():
    return {"message": "Successfully logged out. Client token cleared."}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
