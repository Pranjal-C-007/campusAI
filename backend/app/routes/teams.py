from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth.deps import get_current_user, get_optional_current_user
from app.database.connection import get_db
from app.models.event import Event
from app.models.notification import Notification
from app.models.team import Team, TeamMember, TeamRequirement
from app.models.user import Department, StudentProfile, StudentSkill, User
from app.schemas.team import (
    TeamCreate,
    TeamJoinRequest,
    TeamOut,
    TeamRequestDecision,
    TeamUpdate,
    TeammateRecommendation,
)
from app.services.team_matching import find_matching_teammates

router = APIRouter(prefix="/teams", tags=["AI Team Builder"])


def _to_naive_local(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is not None:
        return dt.astimezone().replace(tzinfo=None)
    return dt


def _sync_team_capacity(team: Team) -> None:
    req = team.requirements
    team_size = (req.team_size if req and req.team_size else (1 + (req.spots_available if req else 3)))
    accepted_count = sum(1 for m in (team.members or []) if m.status == "ACCEPTED")
    remaining = max(0, team_size - accepted_count)
    if req:
        req.team_size = team_size
        req.spots_available = remaining
    if team.status not in ("COMPLETED", "CLOSED"):
        team.status = "FULL" if remaining == 0 else "OPEN"


def _serialize_team(team: Team, current_user: Optional[User] = None) -> dict:
    req = team.requirements
    team_size = req.team_size if req and req.team_size else (1 + (req.spots_available if req else 3))
    members = team.members or []
    accepted = [m for m in members if m.status == "ACCEPTED"]
    pending = [m for m in members if m.status == "PENDING"]
    spots_remaining = max(0, team_size - len(accepted))

    my_status = None
    if current_user:
        for m in members:
            if m.user_id == current_user.id:
                my_status = m.status
                break

    serialized_members = []
    for m in members:
        u = m.user
        sp = u.student_profile if u else None
        skills = [ss.skill.name for ss in (sp.skills if sp else []) if ss.skill]
        serialized_members.append(
            {
                "id": m.id,
                "user_id": m.user_id,
                "user_name": u.full_name if u else "Member",
                "department_name": u.department.name if u and u.department else None,
                "semester": sp.semester if sp else None,
                "skills": skills,
                "role_in_team": m.role_in_team,
                "application_message": m.application_message,
                "status": m.status,
                "joined_at": m.joined_at,
            }
        )

    return {
        "id": team.id,
        "title": team.title,
        "description": team.description,
        "category": team.category or "Academic Project",
        "creator_id": team.creator_id,
        "creator_name": team.creator.full_name if team.creator else "Student",
        "department_id": team.department_id,
        "department_name": team.department.name if team.department else "All Departments",
        "event_id": team.event_id,
        "event_title": team.event.title if team.event else None,
        "application_deadline": team.application_deadline,
        "status": team.status,
        "team_size": team_size,
        "accepted_count": len(accepted),
        "spots_remaining": spots_remaining,
        "pending_count": len(pending),
        "my_membership_status": my_status,
        "created_at": team.created_at,
        "requirements": req,
        "members": serialized_members,
    }


def _load_team_query(db: Session):
    return db.query(Team).options(
        joinedload(Team.creator),
        joinedload(Team.department),
        joinedload(Team.event),
        joinedload(Team.requirements),
        joinedload(Team.members)
        .joinedload(TeamMember.user)
        .joinedload(User.department),
        joinedload(Team.members)
        .joinedload(TeamMember.user)
        .joinedload(User.student_profile)
        .joinedload(StudentProfile.skills)
        .joinedload(StudentSkill.skill),
    )


@router.get("", response_model=List[TeamOut])
def get_teams(
    search: Optional[str] = None,
    skill: Optional[str] = None,
    department_id: Optional[int] = None,
    category: Optional[str] = None,
    status_filter: Optional[str] = None,
    event_id: Optional[int] = None,
    mine_only: bool = False,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    query = _load_team_query(db)

    if department_id:
        query = query.filter(Team.department_id == department_id)
    if category and category.upper() != "ALL":
        query = query.filter(Team.category.ilike(category.strip()))
    if status_filter and status_filter.upper() != "ALL":
        query = query.filter(Team.status == status_filter.upper())
    if event_id:
        query = query.filter(Team.event_id == event_id)

    teams = query.order_by(Team.created_at.desc()).all()

    results = []
    search_low = search.strip().lower() if search and search.strip() else None
    skill_low = skill.strip().lower() if skill and skill.strip() and skill.strip().upper() != "ALL" else None

    for t in teams:
        req_skills_str = (t.requirements.required_skills if t.requirements else "") or ""
        if search_low:
            haystack = f"{t.title} {t.description} {t.category} {req_skills_str} {t.creator.full_name if t.creator else ''}".lower()
            if search_low not in haystack:
                continue
        if skill_low and skill_low not in req_skills_str.lower():
            continue
        if mine_only and current_user:
            is_related = t.creator_id == current_user.id or any(m.user_id == current_user.id for m in t.members)
            if not is_related:
                continue
        results.append(_serialize_team(t, current_user))

    return results


@router.post("", response_model=TeamOut, status_code=status.HTTP_201_CREATED)
def create_team(
    req: TeamCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if req.department_id is not None:
        dept = db.query(Department).filter(Department.id == req.department_id).first()
        if not dept:
            raise HTTPException(status_code=404, detail="Selected department not found.")

    if req.event_id is not None:
        ev = db.query(Event).filter(Event.id == req.event_id).first()
        if not ev:
            raise HTTPException(status_code=404, detail="Linked event not found.")

    team_size = req.requirement.team_size or ((req.requirement.spots_available or 3) + 1)
    spots_open = max(1, team_size - 1)

    team = Team(
        title=req.title.strip(),
        description=req.description.strip(),
        category=req.category or "Academic Project",
        creator_id=current_user.id,
        department_id=req.department_id or current_user.department_id,
        event_id=req.event_id,
        application_deadline=_to_naive_local(req.application_deadline),
        status="OPEN",
    )
    db.add(team)
    db.commit()
    db.refresh(team)

    requirement = TeamRequirement(
        team_id=team.id,
        required_skills=req.requirement.required_skills.strip(),
        preferred_experience=req.requirement.preferred_experience or "Intermediate",
        preferred_department=req.requirement.preferred_department,
        target_semester=req.requirement.target_semester,
        team_size=team_size,
        spots_available=spots_open,
    )
    db.add(requirement)

    lead_member = TeamMember(
        team_id=team.id,
        user_id=current_user.id,
        role_in_team="Team Lead / Owner",
        status="ACCEPTED",
    )
    db.add(lead_member)
    db.commit()

    created = _load_team_query(db).filter(Team.id == team.id).first()
    return _serialize_team(created, current_user)


@router.put("/{team_id}", response_model=TeamOut)
def update_team(
    team_id: int,
    req: TeamUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    team = _load_team_query(db).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Project team not found")

    if team.creator_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Only the project owner can update this team.")

    data = req.model_dump(exclude_unset=True)
    if "title" in data and data["title"]:
        team.title = data["title"].strip()
    if "description" in data and data["description"]:
        team.description = data["description"].strip()
    if "category" in data and data["category"]:
        team.category = data["category"]
    if "application_deadline" in data:
        team.application_deadline = _to_naive_local(data["application_deadline"])
    if "required_skills" in data and data["required_skills"] and team.requirements:
        team.requirements.required_skills = data["required_skills"].strip()
    if "team_size" in data and data["team_size"] and team.requirements:
        accepted_count = sum(1 for m in team.members if m.status == "ACCEPTED")
        if data["team_size"] < accepted_count:
            raise HTTPException(
                status_code=400,
                detail=f"Team size cannot be smaller than current accepted members ({accepted_count}).",
            )
        team.requirements.team_size = data["team_size"]
    if "status" in data and data["status"]:
        st = data["status"].upper()
        if st not in ("OPEN", "FULL", "COMPLETED", "CLOSED"):
            raise HTTPException(status_code=400, detail="Invalid team status.")
        team.status = st

    _sync_team_capacity(team)
    db.commit()
    refreshed = _load_team_query(db).filter(Team.id == team.id).first()
    return _serialize_team(refreshed, current_user)


@router.get("/{team_id}/recommendations", response_model=List[TeammateRecommendation])
def get_recommendations(
    team_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    team = (
        db.query(Team)
        .options(joinedload(Team.requirements), joinedload(Team.members), joinedload(Team.department))
        .filter(Team.id == team_id)
        .first()
    )
    if not team or not team.requirements:
        raise HTTPException(status_code=404, detail="Team or project requirements not found")

    exclude_ids = {current_user.id}
    for m in team.members:
        if m.status in ("ACCEPTED", "PENDING"):
            exclude_ids.add(m.user_id)

    return find_matching_teammates(
        db=db,
        requirement=team.requirements,
        exclude_user_ids=exclude_ids,
        team=team,
    )


@router.post("/{team_id}/join")
def request_join_team(
    team_id: int,
    role: str = "Project Contributor",
    req: Optional[TeamJoinRequest] = Body(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    team = (
        db.query(Team)
        .options(joinedload(Team.requirements), joinedload(Team.members))
        .filter(Team.id == team_id)
        .first()
    )
    if not team:
        raise HTTPException(status_code=404, detail="Project team not found")

    _sync_team_capacity(team)
    if team.status in ("FULL", "COMPLETED", "CLOSED"):
        raise HTTPException(status_code=400, detail=f"This project is currently {team.status} and not accepting requests.")

    if team.application_deadline and datetime.now() > team.application_deadline:
        raise HTTPException(status_code=400, detail="The application deadline for this project has passed.")

    existing = (
        db.query(TeamMember)
        .filter(TeamMember.team_id == team_id, TeamMember.user_id == current_user.id)
        .first()
    )
    if existing:
        if existing.status == "ACCEPTED":
            raise HTTPException(status_code=400, detail="You are already an accepted member of this project.")
        if existing.status == "PENDING":
            raise HTTPException(status_code=400, detail="You already have a pending join request for this project.")
        raise HTTPException(status_code=400, detail="You have already submitted an application to this project.")

    chosen_role = (req.role if req and req.role else role) or "Project Contributor"
    msg = req.message.strip() if req and req.message else None

    member = TeamMember(
        team_id=team_id,
        user_id=current_user.id,
        role_in_team=chosen_role.strip(),
        application_message=msg,
        status="PENDING",
    )
    db.add(member)

    db.add(
        Notification(
            user_id=team.creator_id,
            title="New Team Join Request",
            message=f"{current_user.full_name} requested to join '{team.title}' as {chosen_role}.",
            notification_type="TEAM_MATCH",
            link_url="/student/team-builder",
        )
    )
    db.commit()

    return {"message": f"Join request sent to {team.title}! Awaiting owner approval.", "status": "PENDING"}


@router.put("/{team_id}/requests/{member_id}", response_model=TeamOut)
def decide_join_request(
    team_id: int,
    member_id: int,
    req: TeamRequestDecision,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    team = _load_team_query(db).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Project team not found")

    if team.creator_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Only the project owner can accept or reject requests.")

    member = (
        db.query(TeamMember)
        .filter(TeamMember.id == member_id, TeamMember.team_id == team_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Join request not found")

    action = (req.action or "").strip().upper()
    if action not in ("ACCEPT", "REJECT"):
        raise HTTPException(status_code=400, detail="Action must be ACCEPT or REJECT.")

    if member.status != "PENDING":
        raise HTTPException(status_code=400, detail=f"Request has already been {member.status.lower()}.")

    if action == "ACCEPT":
        req_obj = team.requirements
        team_size = req_obj.team_size if req_obj and req_obj.team_size else 4
        accepted_count = sum(1 for m in team.members if m.status == "ACCEPTED")
        if accepted_count >= team_size:
            raise HTTPException(status_code=400, detail="Team has already reached maximum team size.")

        member.status = "ACCEPTED"
        _sync_team_capacity(team)
        db.add(
            Notification(
                user_id=member.user_id,
                title=f"Team Request Accepted: {team.title[:45]}",
                message=f"You have been accepted into '{team.title}' as {member.role_in_team}!",
                notification_type="TEAM_MATCH",
                link_url="/student/team-builder",
            )
        )
    else:
        member.status = "REJECTED"
        db.add(
            Notification(
                user_id=member.user_id,
                title=f"Team Request Update: {team.title[:45]}",
                message=f"Your join request for '{team.title}' was not accepted at this time.",
                notification_type="TEAM_MATCH",
                link_url="/student/team-builder",
            )
        )

    db.commit()
    refreshed = _load_team_query(db).filter(Team.id == team.id).first()
    return _serialize_team(refreshed, current_user)
