from typing import Dict, Any, List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.room import Room, Building
from app.models.notice import Notice
from app.models.bus import BusRoute
from app.models.study_spot import StudySpot
from app.models.navigation import CampusLocation
from app.models.event import Event
from app.models.team import Team

router = APIRouter(prefix="/search", tags=["Global Campus Search"])


@router.get("")
def global_campus_search(
    q: str = Query(..., min_length=1),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    query_str = f"%{q.strip()}%"

    # 1. Search Rooms
    rooms = db.query(Room).filter(
        (Room.room_number.ilike(query_str)) |
        (Room.name.ilike(query_str)) |
        (Room.room_type.ilike(query_str))
    ).limit(5).all()

    # 2. Search Buildings
    buildings = db.query(Building).filter(
        (Building.name.ilike(query_str)) |
        (Building.code.ilike(query_str)) |
        (Building.description.ilike(query_str))
    ).limit(5).all()

    # 3. Search Notices
    notices = db.query(Notice).filter(
        Notice.is_published == True,
        Notice.is_archived == False,
        (Notice.title.ilike(query_str)) |
        (Notice.content.ilike(query_str)) |
        (Notice.category.ilike(query_str))
    ).limit(5).all()

    # 4. Search Bus Routes
    buses = db.query(BusRoute).filter(
        (BusRoute.route_name.ilike(query_str)) |
        (BusRoute.route_code.ilike(query_str)) |
        (BusRoute.start_point.ilike(query_str)) |
        (BusRoute.end_point.ilike(query_str))
    ).limit(5).all()

    # 5. Search Study Spots
    study_spots = db.query(StudySpot).filter(
        (StudySpot.name.ilike(query_str)) |
        (StudySpot.location_details.ilike(query_str)) |
        (StudySpot.best_for.ilike(query_str))
    ).limit(5).all()

    # 6. Search Campus Locations
    locations = db.query(CampusLocation).filter(
        (CampusLocation.name.ilike(query_str)) |
        (CampusLocation.category.ilike(query_str)) |
        (CampusLocation.description.ilike(query_str))
    ).limit(5).all()

    # 7. Search Campus Events
    events = db.query(Event).filter(
        Event.status != "CANCELLED",
        (Event.title.ilike(query_str)) |
        (Event.description.ilike(query_str)) |
        (Event.venue.ilike(query_str)) |
        (Event.category.ilike(query_str))
    ).limit(5).all()

    # 8. Search Open Team Builder Projects
    teams = db.query(Team).filter(
        (Team.title.ilike(query_str)) |
        (Team.description.ilike(query_str)) |
        (Team.category.ilike(query_str))
    ).limit(5).all()

    total_results = (
        len(rooms) + len(buildings) + len(notices) +
        len(buses) + len(study_spots) + len(locations) +
        len(events) + len(teams)
    )

    return {
        "query": q,
        "total_results": total_results,
        "results": {
            "rooms": [
                {
                    "id": r.id,
                    "title": f"{r.room_number} – {r.name or r.room_type}",
                    "subtitle": f"{r.building.name if r.building else ''} (Cap: {r.capacity})",
                    "type": "room",
                    "link": f"/student/rooms?search={r.room_number}"
                } for r in rooms
            ],
            "buildings": [
                {
                    "id": b.id,
                    "title": b.name,
                    "subtitle": f"Code: {b.code} • {b.total_floors} Floors",
                    "type": "building",
                    "link": f"/student/navigation"
                } for b in buildings
            ],
            "notices": [
                {
                    "id": n.id,
                    "title": n.title,
                    "subtitle": f"Priority: {n.priority} • {n.created_at.strftime('%d %b %Y')}",
                    "type": "notice",
                    "link": f"/student/notices/{n.id}"
                } for n in notices
            ],
            "buses": [
                {
                    "id": bus.id,
                    "title": f"{bus.route_code}: {bus.route_name}",
                    "subtitle": f"{bus.start_point} ➔ {bus.end_point}",
                    "type": "bus",
                    "link": "/student/buses"
                } for bus in buses
            ],
            "study_spots": [
                {
                    "id": s.id,
                    "title": s.name,
                    "subtitle": f"{s.noise_level} • {s.location_details}",
                    "type": "study_spot",
                    "link": "/student/study-spots"
                } for s in study_spots
            ],
            "locations": [
                {
                    "id": loc.id,
                    "title": loc.name,
                    "subtitle": f"Category: {loc.category}",
                    "type": "location",
                    "link": "/student/navigation"
                } for loc in locations
            ],
            "events": [
                {
                    "id": ev.id,
                    "title": ev.title,
                    "subtitle": f"{ev.category} • {ev.venue} ({ev.status})",
                    "type": "event",
                    "link": "/student/events"
                } for ev in events
            ],
            "teams": [
                {
                    "id": tm.id,
                    "title": tm.title,
                    "subtitle": f"{tm.category} • Status: {tm.status}",
                    "type": "team",
                    "link": "/student/team-builder"
                } for tm in teams
            ]
        }
    }
