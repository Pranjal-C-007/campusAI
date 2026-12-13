from pydantic import BaseModel
from typing import Optional, List


class BusStopOut(BaseModel):
    id: int
    stop_name: str
    stop_order: int
    pickup_time: Optional[str] = None
    drop_time: Optional[str] = None
    landmark: Optional[str] = None

    class Config:
        from_attributes = True


class BusOut(BaseModel):
    id: int
    bus_number: str
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    capacity: int
    status: str
    current_location_note: str

    class Config:
        from_attributes = True


class BusRouteOut(BaseModel):
    id: int
    route_name: str
    route_code: str
    start_point: str
    end_point: str
    morning_departure: Optional[str] = None
    evening_departure: Optional[str] = None
    description: Optional[str] = None
    bus: Optional[BusOut] = None
    stops: List[BusStopOut] = []

    class Config:
        from_attributes = True


class BusCreate(BaseModel):
    bus_number: str
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    capacity: Optional[int] = 50
    status: Optional[str] = "ON_ROUTE"
    current_location_note: Optional[str] = "Main Campus Gate"
