import re
from typing import Any, Dict, List, Optional, Set
from sqlalchemy.orm import Session, joinedload
from app.models.team import Team, TeamRequirement
from app.models.user import StudentProfile, StudentSkill, User


def _semester_to_year(sem: Optional[int]) -> str:
    if not sem:
        return "Undergraduate"
    if sem <= 2:
        return "1st Year"
    if sem <= 4:
        return "2nd Year"
    if sem <= 6:
        return "3rd Year"
    return "Final Year"


def _tokenize(text: str) -> Set[str]:
    return {t for t in re.findall(r"[a-z0-9+#]+", (text or "").lower()) if len(t) >= 2}


def find_matching_teammates(
    db: Session,
    requirement: TeamRequirement,
    exclude_user_ids: Set[int],
    team: Optional[Team] = None,
) -> List[Dict[str, Any]]:
    """
    Explains why each candidate student is recommended based on:
    - Matching technical skills vs project requirements
    - Shared interests vs project domain/title/description
    - Department compatibility
    - Academic year / semester alignment & project experience
    """
    req_skills_raw = [s.strip().lower() for s in (requirement.required_skills or "").split(",") if s.strip()]
    project_context_tokens = _tokenize(
        f"{team.title if team else ''} {team.description if team else ''} {team.category if team else ''} {requirement.required_skills}"
    )

    students = (
        db.query(StudentProfile)
        .join(User)
        .options(
            joinedload(StudentProfile.user),
            joinedload(StudentProfile.department),
            joinedload(StudentProfile.skills).joinedload(StudentSkill.skill),
        )
        .filter(User.is_active == True, User.role == "STUDENT")
        .all()
    )

    recommendations = []

    for sp in students:
        student_user = sp.user
        if not student_user or student_user.id in exclude_user_ids:
            continue

        all_skills = [ss.skill.name for ss in sp.skills if ss.skill]
        matched_skills: List[str] = []
        skill_rank_points = 0.0

        for req_skill in req_skills_raw:
            for ss in sp.skills:
                if not ss.skill:
                    continue
                s_name = ss.skill.name
                s_low = s_name.lower()
                if req_skill in s_low or s_low in req_skill:
                    if s_name not in matched_skills:
                        matched_skills.append(s_name)
                    prof = (ss.proficiency_level or "Intermediate").lower()
                    skill_rank_points += 1.0 if prof == "advanced" else (0.85 if prof == "intermediate" else 0.65)
                    break

        # Shared interests detection
        interest_items = [i.strip() for i in (sp.interests or "").split(",") if i.strip()]
        shared_interests: List[str] = []
        for interest in interest_items:
            i_tokens = _tokenize(interest)
            if i_tokens & project_context_tokens:
                shared_interests.append(interest)

        # Department compatibility
        dept_name = sp.department.name if sp.department else ""
        pref_dept = (requirement.preferred_department or (team.department.name if team and team.department else "") or "").lower()
        dept_compatible = False
        if pref_dept and dept_name:
            dept_compatible = pref_dept in dept_name.lower() or dept_name.lower() in pref_dept
        elif team and team.department_id and sp.department_id == team.department_id:
            dept_compatible = True

        # Build clear human-readable match reasons (no opaque numeric score shown to students)
        match_reasons: List[str] = []
        if matched_skills:
            match_reasons.append(f"Matches required project skills: {', '.join(matched_skills)}")
        if shared_interests:
            match_reasons.append(f"Shares relevant interests in {', '.join(shared_interests[:3])}")
        if dept_compatible and dept_name:
            match_reasons.append(f"Compatible department ({dept_name})")
        if requirement.target_semester and sp.semester:
            diff = abs(requirement.target_semester - sp.semester)
            if diff == 0:
                match_reasons.append(f"Matches target academic level (Semester {sp.semester})")
            elif diff == 1:
                match_reasons.append(f"Close academic year (Semester {sp.semester})")
        if sp.project_experience and sp.project_experience.strip():
            exp_tokens = _tokenize(sp.project_experience)
            if exp_tokens & project_context_tokens:
                match_reasons.append("Has relevant prior project experience in this domain")
            else:
                match_reasons.append("Has documented prior project experience")
        if (sp.availability or "").lower() in ("flexible", "immediate"):
            match_reasons.append(f"Available for collaboration ({sp.availability})")

        if not match_reasons:
            match_reasons.append(
                f"Active {dept_name or 'Engineering'} student ({_semester_to_year(sp.semester)}) open to collaboration"
            )

        # Internal ranking key only for ordering candidates best-first
        internal_rank = (
            skill_rank_points * 10.0
            + len(shared_interests) * 4.0
            + (3.0 if dept_compatible else 0.0)
            + (2.0 if sp.project_experience else 0.0)
            + (1.5 if (sp.availability or "").lower() in ("flexible", "immediate") else 0.0)
        )

        recommendations.append(
            (
                internal_rank,
                {
                    "user_id": student_user.id,
                    "full_name": student_user.full_name,
                    "email": student_user.email,
                    "department": dept_name or "Engineering",
                    "semester": sp.semester,
                    "academic_year": _semester_to_year(sp.semester),
                    "skills": all_skills,
                    "matched_skills": matched_skills,
                    "shared_interests": shared_interests,
                    "interests": sp.interests,
                    "project_experience": sp.project_experience,
                    "availability": sp.availability,
                    "department_compatible": dept_compatible,
                    "match_reasons": match_reasons,
                },
            )
        )

    recommendations.sort(key=lambda item: item[0], reverse=True)
    return [item[1] for item in recommendations[:10]]
