from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.team import Team, TeamRequirement, TeamMember
from app.models.notification import Notification
from app.models.user import User
from app.schemas.team import TeamCreate, TeamOut, TeammateRecommendation
from app.auth.deps import get_current_user
from app.services.team_matching import find_matching_teammates

router = APIRouter(prefix="/teams", tags=["AI Team Builder"])


@router.get("", response_model=List[TeamOut])
def get_teams(db: Session = Depends(get_db)):
    teams = db.query(Team).order_by(Team.created_at.desc()).all()
    results = []
    for t in teams:
        results.append({
            "id": t.id,
            "title": t.title,
            "description": t.description,
            "creator_id": t.creator_id,
            "creator_name": t.creator.full_name if t.creator else "Student",
            "status": t.status,
            "created_at": t.created_at,
            "requirements": t.requirements,
            "members": [
                {
                    "id": m.id,
                    "user_id": m.user_id,
                    "user_name": m.user.full_name if m.user else "Member",
                    "role_in_team": m.role_in_team,
                    "status": m.status,
                    "joined_at": m.joined_at
                } for m in t.members
            ]
        })
    return results


@router.post("", response_model=TeamOut)
def create_team(
    req: TeamCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    team = Team(
        title=req.title,
        description=req.description,
        creator_id=current_user.id,
        department_id=req.department_id or current_user.department_id,
        status="OPEN"
    )
    db.add(team)
    db.commit()
    db.refresh(team)

    requirement = TeamRequirement(
        team_id=team.id,
        required_skills=req.requirement.required_skills,
        preferred_experience=req.requirement.preferred_experience or "Intermediate",
        preferred_department=req.requirement.preferred_department,
        target_semester=req.requirement.target_semester,
        spots_available=req.requirement.spots_available or 3
    )
    db.add(requirement)

    # Add creator as lead member
    lead_member = TeamMember(
        team_id=team.id,
        user_id=current_user.id,
        role_in_team="Team Lead / Creator",
        status="ACCEPTED"
    )
    db.add(lead_member)
    db.commit()
    db.refresh(team)

    return {
        "id": team.id,
        "title": team.title,
        "description": team.description,
        "creator_id": team.creator_id,
        "creator_name": current_user.full_name,
        "status": team.status,
        "created_at": team.created_at,
        "requirements": requirement,
        "members": [
            {
                "id": lead_member.id,
                "user_id": lead_member.user_id,
                "user_name": current_user.full_name,
                "role_in_team": lead_member.role_in_team,
                "status": lead_member.status,
                "joined_at": lead_member.joined_at
            }
        ]
    }


@router.get("/{team_id}/recommendations", response_model=List[TeammateRecommendation])
def get_recommendations(
    team_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team or not team.requirements:
        raise HTTPException(status_code=404, detail="Team or project requirements not found")

    return find_matching_teammates(
        db=db,
        requirement=team.requirements,
        exclude_user_id=current_user.id
    )


@router.post("/{team_id}/join")
def join_team(
    team_id: int,
    role: str = "Developer",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")

    existing = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == current_user.id
    ).first()
    if existing:
        return {"message": "You are already a member or applicant of this team."}

    member = TeamMember(
        team_id=team_id,
        user_id=current_user.id,
        role_in_team=role,
        status="ACCEPTED"
    )
    db.add(member)

    # Notify team creator
    db.add(Notification(
        user_id=team.creator_id,
        title="New Teammate Joined!",
        message=f"{current_user.full_name} joined your project team '{team.title}' as {role}.",
        notification_type="TEAM_MATCH",
        link_url="/student/team-builder"
    ))
    db.commit()

    return {"message": f"Successfully joined {team.title}!"}
