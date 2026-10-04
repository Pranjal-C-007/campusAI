from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.models.user import User, StudentProfile, StudentSkill, Skill
from app.models.team import TeamRequirement


def find_matching_teammates(db: Session, requirement: TeamRequirement, exclude_user_id: int) -> List[Dict[str, Any]]:
    """
    Evaluates students across campus against team requirements:
    - Required skill match (60%)
    - Department match (15%)
    - Semester proximity (15%)
    - Availability (10%)
    Returns top candidates sorted by compatibility score.
    """
    req_skills_raw = [s.strip().lower() for s in requirement.required_skills.split(",") if s.strip()]
    
    # Query all students with their skills and departments
    students = (
        db.query(StudentProfile)
        .join(User)
        .filter(User.id != exclude_user_id, User.is_active == True)
        .all()
    )

    matches = []

    for sp in students:
        student_user = sp.user
        student_skill_objs = sp.skills
        student_skill_names = [ss.skill.name.lower() for ss in student_skill_objs]

        # 1. Skill overlap
        matched_skills = []
        skill_score = 0.0
        if req_skills_raw:
            for req_skill in req_skills_raw:
                for ss in student_skill_objs:
                    s_name = ss.skill.name.lower()
                    if req_skill in s_name or s_name in req_skill:
                        matched_skills.append(ss.skill.name)
                        # Add weight according to proficiency
                        prof = (ss.proficiency_level or "Intermediate").lower()
                        weight = 1.0 if prof == "advanced" else (0.8 if prof == "intermediate" else 0.6)
                        skill_score += weight
                        break
            skill_ratio = min(1.0, skill_score / len(req_skills_raw))
        else:
            skill_ratio = 0.5

        final_score = skill_ratio * 60.0

        # 2. Department match (15%)
        dept_name = sp.department.name if sp.department else ""
        if requirement.preferred_department and requirement.preferred_department.lower() in dept_name.lower():
            final_score += 15.0
        elif dept_name:
            final_score += 8.0

        # 3. Semester proximity (15%)
        if requirement.target_semester and sp.semester:
            diff = abs(requirement.target_semester - sp.semester)
            if diff == 0:
                final_score += 15.0
            elif diff == 1:
                final_score += 10.0
            elif diff <= 2:
                final_score += 5.0
        else:
            final_score += 10.0

        # 4. Availability (10%)
        if (sp.availability or "").lower() in ["flexible", "immediate", "active"]:
            final_score += 10.0
        else:
            final_score += 5.0

        compatibility = round(min(100.0, max(20.0, final_score)), 1)

        # Build helpful reason description
        if matched_skills:
            reason = f"Matches {len(matched_skills)} required skill(s): {', '.join(matched_skills[:3])} with {sp.availability.lower()} availability."
        else:
            reason = f"Enthusiastic candidate from {dept_name or 'Engineering'} ready for collaborative development."

        matches.append({
            "user_id": student_user.id,
            "full_name": student_user.full_name,
            "email": student_user.email,
            "department": dept_name,
            "semester": sp.semester,
            "cgpa": sp.cgpa,
            "matched_skills": list(set(matched_skills)),
            "compatibility_score": compatibility,
            "reason": reason
        })

    matches.sort(key=lambda x: x["compatibility_score"], reverse=True)
    return matches[:10]  # Top 10 recommendations
