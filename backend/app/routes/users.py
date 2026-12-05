from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.user import User, Department, Skill, StudentProfile, StudentSkill, FacultyProfile
from app.schemas.user import UserOut, UserUpdate, DepartmentOut, SkillOut
from app.auth.deps import get_current_user

router = APIRouter(prefix="/users", tags=["Users & Profiles"])


@router.get("/departments", response_model=List[DepartmentOut])
def get_departments(db: Session = Depends(get_db)):
    return db.query(Department).all()


@router.get("/skills", response_model=List[SkillOut])
def get_skills(db: Session = Depends(get_db)):
    return db.query(Skill).all()


@router.put("/profile", response_model=UserOut)
def update_profile(
    req: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if req.full_name:
        current_user.full_name = req.full_name
    if req.phone is not None:
        current_user.phone = req.phone
    if req.avatar_url:
        current_user.avatar_url = req.avatar_url
    if req.department_id is not None:
        dept = db.query(Department).filter(Department.id == req.department_id).first()
        if not dept:
            raise HTTPException(status_code=404, detail="Selected department not found")
        current_user.department_id = req.department_id

    if current_user.role == "STUDENT" and current_user.student_profile:
        sp = current_user.student_profile
        if req.department_id is not None:
            sp.department_id = req.department_id
        if req.semester is not None and 1 <= req.semester <= 8:
            sp.semester = req.semester
        if req.bio is not None:
            sp.bio = req.bio
        if req.interests is not None:
            sp.interests = req.interests
        if req.project_experience is not None:
            sp.project_experience = req.project_experience
        if req.availability is not None:
            sp.availability = req.availability
        
        # Update skills if provided
        if req.skills is not None:
            # Delete old student skills
            db.query(StudentSkill).filter(StudentSkill.student_id == sp.id).delete()
            for skill_name in req.skills:
                skill_obj = db.query(Skill).filter(Skill.name.ilike(skill_name.strip())).first()
                if not skill_obj:
                    skill_obj = Skill(name=skill_name.strip(), category="General")
                    db.add(skill_obj)
                    db.commit()
                db.add(StudentSkill(student_id=sp.id, skill_id=skill_obj.id, proficiency_level="Intermediate"))

    elif current_user.role == "FACULTY" and current_user.faculty_profile:
        fp = current_user.faculty_profile
        if req.cabin_location is not None:
            fp.cabin_location = req.cabin_location
        if req.office_hours is not None:
            fp.office_hours = req.office_hours

    db.commit()
    db.refresh(current_user)
    return current_user
