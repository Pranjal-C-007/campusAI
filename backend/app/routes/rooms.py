from datetime import datetime, time
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.room import Room, Building, Floor, RoomSchedule, RoomReservation
from app.schemas.room import RoomOut, BuildingOut, RoomReservationCreate, RoomReservationOut
from app.models.user import User
from app.auth.deps import get_current_user

router = APIRouter(prefix="/rooms", tags=["Classrooms & Availability"])


def calculate_room_status(room: Room, db: Session) -> dict:
    """
    Computes real-time dynamic room status:
    1. Checks active approved reservations for current datetime.
    2. Checks timetable schedules for current weekday and current time.
    3. Finds next upcoming occupancy.
    """
    now = datetime.now()
    current_weekday = now.weekday()  # 0=Monday, 6=Sunday
    current_time = now.time()

    # 1. Check reservation
    active_res = db.query(RoomReservation).filter(
        RoomReservation.room_id == room.id,
        RoomReservation.status == "APPROVED",
        RoomReservation.start_datetime <= now,
        RoomReservation.end_datetime >= now
    ).first()

    if active_res:
        return {
            "status": "RESERVED",
            "current_occupant": f"Reserved: {active_res.purpose}",
            "next_occupied_period": f"Until {active_res.end_datetime.strftime('%I:%M %p')}"
        }

    # 2. Check timetable schedule
    active_sched = db.query(RoomSchedule).filter(
        RoomSchedule.room_id == room.id,
        RoomSchedule.day_of_week == current_weekday,
        RoomSchedule.start_time <= current_time,
        RoomSchedule.end_time >= current_time
    ).first()

    if active_sched:
        return {
            "status": "OCCUPIED",
            "current_occupant": f"{active_sched.subject} ({active_sched.faculty_name or 'Faculty'})",
            "next_occupied_period": f"Until {active_sched.end_time.strftime('%I:%M %p')}"
        }

    # 3. If available, find next upcoming schedule today
    next_sched = db.query(RoomSchedule).filter(
        RoomSchedule.room_id == room.id,
        RoomSchedule.day_of_week == current_weekday,
        RoomSchedule.start_time > current_time
    ).order_by(RoomSchedule.start_time.asc()).first()

    next_period = "Free for the rest of today"
    if next_sched:
        next_period = f"Next occupied at {next_sched.start_time.strftime('%I:%M %p')} ({next_sched.subject})"

    return {
        "status": "AVAILABLE",
        "current_occupant": None,
        "next_occupied_period": next_period
    }


@router.get("", response_model=List[RoomOut])
def get_rooms(
    building_id: Optional[int] = None,
    floor_number: Optional[int] = None,
    room_type: Optional[str] = None,
    min_capacity: Optional[int] = None,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Room).filter(Room.is_active == True)
    if building_id:
        query = query.filter(Room.building_id == building_id)
    if room_type and room_type.lower() != "all":
        query = query.filter(Room.room_type.ilike(f"%{room_type}%"))
    if min_capacity:
        query = query.filter(Room.capacity >= min_capacity)
    if search:
        query = query.filter(
            (Room.room_number.ilike(f"%{search}%")) |
            (Room.name.ilike(f"%{search}%"))
        )

    all_rooms = query.all()
    results = []

    for r in all_rooms:
        if floor_number is not None and r.floor and r.floor.floor_number != floor_number:
            continue

        calc = calculate_room_status(r, db)
        if status_filter and status_filter.upper() != "ALL" and calc["status"] != status_filter.upper():
            continue

        results.append({
            "id": r.id,
            "room_number": r.room_number,
            "name": r.name,
            "building_id": r.building_id,
            "floor_id": r.floor_id,
            "building_name": r.building.name if r.building else "Main Building",
            "floor_number": r.floor.floor_number if r.floor else 0,
            "room_type": r.room_type,
            "capacity": r.capacity,
            "has_projector": r.has_projector,
            "has_ac": r.has_ac,
            "has_computers": r.has_computers,
            "status": calc["status"],
            "current_occupant": calc["current_occupant"],
            "next_occupied_period": calc["next_occupied_period"]
        })

    return results


@router.get("/buildings", response_model=List[BuildingOut])
def get_buildings(db: Session = Depends(get_db)):
    return db.query(Building).all()


@router.post("/reserve", response_model=RoomReservationOut)
def reserve_room(
    req: RoomReservationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    room = db.query(Room).filter(Room.id == req.room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    reservation = RoomReservation(
        room_id=req.room_id,
        user_id=current_user.id,
        purpose=req.purpose,
        start_datetime=req.start_datetime,
        end_datetime=req.end_datetime,
        status="APPROVED"
    )
    db.add(reservation)
    db.commit()
    db.refresh(reservation)
    return reservation
