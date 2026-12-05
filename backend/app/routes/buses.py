from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.bus import Bus, BusRoute, BusStop
from app.schemas.bus import BusRouteOut, BusOut, BusCreate
from app.auth.deps import require_role
from app.models.user import User

router = APIRouter(prefix="/buses", tags=["Bus Schedules & Routes"])


@router.get("", response_model=List[BusRouteOut])
def get_bus_routes(db: Session = Depends(get_db)):
    return db.query(BusRoute).all()


@router.get("/vehicles", response_model=List[BusOut])
def get_all_buses(db: Session = Depends(get_db)):
    return db.query(Bus).all()


@router.post("", response_model=BusOut)
def create_or_update_bus(
    req: BusCreate,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db)
):
    bus = db.query(Bus).filter(Bus.bus_number == req.bus_number).first()
    if not bus:
        bus = Bus(
            bus_number=req.bus_number,
            driver_name=req.driver_name,
            driver_phone=req.driver_phone,
            capacity=req.capacity or 50,
            status=req.status or "ON_ROUTE",
            current_location_note=req.current_location_note or "Main Gate"
        )
        db.add(bus)
    else:
        bus.driver_name = req.driver_name or bus.driver_name
        bus.driver_phone = req.driver_phone or bus.driver_phone
        bus.capacity = req.capacity or bus.capacity
        bus.status = req.status or bus.status
        bus.current_location_note = req.current_location_note or bus.current_location_note

    db.commit()
    db.refresh(bus)
    return bus
