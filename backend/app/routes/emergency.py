import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.emergency import EmergencyContact
from app.models.notification import Notification
from app.models.user import User
from app.schemas.emergency import EmergencyContactOut, SOSAlertRequest, SOSAlertResponse
from app.auth.deps import get_current_user

router = APIRouter(prefix="/emergency", tags=["Emergency SOS"])


@router.get("/contacts", response_model=List[EmergencyContactOut])
def get_emergency_contacts(db: Session = Depends(get_db)):
    return db.query(EmergencyContact).filter(EmergencyContact.is_active == True).all()


@router.post("/sos", response_model=SOSAlertResponse)
def trigger_sos_alert(
    req: SOSAlertRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    alert_id = f"SOS-{uuid.uuid4().hex[:6].upper()}"
    timestamp_str = datetime.now().strftime("%Y-%m-%d %I:%M:%S %p")

    # Broadcast notification to campus administrators and security
    admins = db.query(User).filter(User.role == "ADMIN").all()
    for admin in admins:
        db.add(Notification(
            user_id=admin.id,
            title=f"EMERGENCY SOS ALERT: {req.category.upper()}",
            message=f"Student {current_user.full_name} ({current_user.phone or 'No phone'}) triggered an SOS alert at location: '{req.current_location}'. Note: {req.message or 'Immediate assistance required'}.",
            notification_type="EMERGENCY",
            link_url="/admin/emergency"
        ))

    db.commit()

    return {
        "status": "DISPATCHED",
        "alert_id": alert_id,
        "message": f"Emergency distress signal broadcasted to Campus Security Control Room. Immediate responders have been alerted for location: '{req.current_location}'.",
        "timestamp": timestamp_str,
        "dispatched_to": "Campus Security & Medical Unit 1",
        "primary_helpline": "+91 98765 43210 (24/7 Control Room)"
    }
