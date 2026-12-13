from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.study_spot import StudySpot
from app.schemas.study_spot import StudySpotOut

router = APIRouter(prefix="/study-spots", tags=["Study Spot Finder"])


@router.get("", response_model=List[StudySpotOut])
def get_study_spots(
    noise_level: Optional[str] = None,
    has_wifi: Optional[bool] = None,
    has_charging: Optional[bool] = None,
    has_computers: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    query = db.query(StudySpot)
    if noise_level and noise_level.upper() != "ALL":
        query = query.filter(StudySpot.noise_level == noise_level.upper())
    if has_wifi is not None:
        query = query.filter(StudySpot.has_wifi == has_wifi)
    if has_charging is not None:
        query = query.filter(StudySpot.has_charging == has_charging)
    if has_computers is not None:
        query = query.filter(StudySpot.has_computers == has_computers)

    spots = query.all()
    return spots
