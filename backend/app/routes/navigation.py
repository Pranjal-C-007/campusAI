from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.navigation import CampusLocation, NavigationNode
from app.schemas.navigation import CampusLocationOut, NavigationNodeOut, PathRequest, PathResponse
from app.services.pathfinding import find_shortest_campus_path

router = APIRouter(prefix="/navigation", tags=["Campus Navigation"])


@router.get("/locations", response_model=List[CampusLocationOut])
def get_campus_locations(db: Session = Depends(get_db)):
    return db.query(CampusLocation).all()


@router.get("/nodes", response_model=List[NavigationNodeOut])
def get_navigation_nodes(db: Session = Depends(get_db)):
    return db.query(NavigationNode).all()


@router.post("/path", response_model=PathResponse)
def calculate_path(req: PathRequest, db: Session = Depends(get_db)):
    result = find_shortest_campus_path(
        db=db,
        source_node_id=req.source_node_id,
        destination_node_id=req.destination_node_id,
        accessible_only=req.accessible_only or False
    )
    if not result:
        raise HTTPException(
            status_code=404,
            detail="No valid campus route could be found between the selected source and destination."
        )
    return result
