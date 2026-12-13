from pydantic import BaseModel
from typing import Dict, List, Any


class AdminStatsOut(BaseModel):
    total_students: int
    total_faculty: int
    active_users: int
    lost_reports: int
    found_reports: int
    resolved_matches: int
    total_notices: int
    available_rooms: int
    total_study_spots: int
    total_bus_routes: int
    rooms_by_status: Dict[str, int]
    items_by_category: Dict[str, int]
    recent_activity: List[Dict[str, Any]]
