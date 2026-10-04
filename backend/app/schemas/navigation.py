from pydantic import BaseModel
from typing import Optional, List


class CampusLocationOut(BaseModel):
    id: int
    name: str
    category: str
    latitude: float
    longitude: float
    description: Optional[str] = None
    image_url: Optional[str] = None
    building_id: Optional[int] = None

    class Config:
        from_attributes = True


class NavigationNodeOut(BaseModel):
    id: int
    name: str
    node_type: str
    latitude: float
    longitude: float
    floor_number: int
    building_id: Optional[int] = None
    room_id: Optional[int] = None

    class Config:
        from_attributes = True


class PathRequest(BaseModel):
    source_node_id: int
    destination_node_id: int
    accessible_only: Optional[bool] = False


class RouteStep(BaseModel):
    step_number: int
    node_id: int
    instruction: str
    latitude: float
    longitude: float
    floor_number: int


class PathResponse(BaseModel):
    source: str
    destination: str
    total_distance_meters: float
    estimated_walking_seconds: int
    steps: List[RouteStep]
    coordinates: List[List[float]]  # [[lat, lng], [lat, lng], ...]
