from datetime import datetime, timedelta
from app.database.connection import SessionLocal, Base, engine
from app.models.maintenance import (
    MaintenanceAsset,
    MaintenanceComplaint,
    MaintenanceStatusHistory,
    MaintenanceLog
)
from app.models.user import User


def seed_maintenance_data():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Check if assets already exist
    if db.query(MaintenanceAsset).first():
        print("Maintenance data already seeded.")
        db.close()
        return

    print("Seeding realistic smart-campus maintenance data...")

    # Get admin and student users
    admin_user = db.query(User).filter(User.role == "ADMIN").first()
    student_user = db.query(User).filter(User.role == "STUDENT").first()
    faculty_user = db.query(User).filter(User.role == "FACULTY").first()

    admin_id = admin_user.id if admin_user else 1
    student_id = student_user.id if student_user else 1
    faculty_id = faculty_user.id if faculty_user else 1

    # 1. Assets
    assets_data = [
        {
            "asset_id": "AST-AC-101",
            "name": "Daikin 2.5-Ton Inverter Air Conditioner",
            "category": "HVAC",
            "building": "Main Academic Block",
            "room_number": "Seminar Hall A",
            "department": "Central Facilities",
            "condition": "FAIR",
            "install_date": "2023-04-12",
            "last_serviced_date": "2026-08-10",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=5)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-AC-101?name=Daikin+2.5-Ton+AC&loc=Main+Academic+Block-Seminar+Hall+A"
        },
        {
            "asset_id": "AST-AC-202",
            "name": "Voltas 2-Ton Split AC Unit",
            "category": "HVAC",
            "building": "Main Academic Block",
            "room_number": "Faculty Room 202",
            "department": "Computer Science",
            "condition": "GOOD",
            "install_date": "2024-01-15",
            "last_serviced_date": "2026-09-01",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=45)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-AC-202?name=Voltas+2-Ton+Split+AC&loc=Main+Academic+Block-Faculty+Room+202"
        },
        {
            "asset_id": "AST-AC-305",
            "name": "Blue Star Precision Server Cooling Unit",
            "category": "HVAC",
            "building": "Science & Research Wing",
            "room_number": "Server Room 305",
            "department": "Central IT",
            "condition": "EXCELLENT",
            "install_date": "2024-06-20",
            "last_serviced_date": "2026-10-01",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=20)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-AC-305?name=Blue+Star+Server+Cooling&loc=Science+Wing-Server+Room+305"
        },
        {
            "asset_id": "AST-PRJ-204",
            "name": "Epson 4K Laser Lecture Projector",
            "category": "PROJECTOR",
            "building": "Main Academic Block",
            "room_number": "Audi-1",
            "department": "Central Facilities",
            "condition": "POOR",
            "install_date": "2022-11-10",
            "last_serviced_date": "2026-07-15",
            "next_maintenance_date": (datetime.utcnow() - timedelta(days=3)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-PRJ-204?name=Epson+4K+Laser+Projector&loc=Main+Academic+Block-Audi-1"
        },
        {
            "asset_id": "AST-PRJ-102",
            "name": "BenQ Ultra-Short Throw DLP Projector",
            "category": "PROJECTOR",
            "building": "Main Academic Block",
            "room_number": "LH-102",
            "department": "Electronics",
            "condition": "GOOD",
            "install_date": "2023-08-05",
            "last_serviced_date": "2026-08-25",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=30)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-PRJ-102?name=BenQ+Short+Throw+Projector&loc=Main+Academic+Block-LH-102"
        },
        {
            "asset_id": "AST-PC-310",
            "name": "Dell Precision 5820 Workstation (RTX 4080)",
            "category": "COMPUTER",
            "building": "Science & Research Wing",
            "room_number": "Lab 302",
            "department": "Computer Science",
            "condition": "EXCELLENT",
            "install_date": "2025-02-10",
            "last_serviced_date": "2026-09-18",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=60)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-PC-310?name=Dell+Precision+Workstation&loc=Science+Wing-Lab+302"
        },
        {
            "asset_id": "AST-PC-108",
            "name": "HP ProDesk 600 G6 Core-i7 Desktop",
            "category": "COMPUTER",
            "building": "Central Library",
            "room_number": "Digital Library Section",
            "department": "Library",
            "condition": "GOOD",
            "install_date": "2023-03-14",
            "last_serviced_date": "2026-06-12",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=12)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-PC-108?name=HP+ProDesk+Desktop&loc=Central+Library-Digital+Library"
        },
        {
            "asset_id": "AST-EQ-401",
            "name": "Tektronix 4-Channel 1GHz Digital Oscilloscope",
            "category": "LAB_EQUIPMENT",
            "building": "Engineering Annex",
            "room_number": "Lab 105",
            "department": "Electronics & Communication",
            "condition": "FAIR",
            "install_date": "2022-09-19",
            "last_serviced_date": "2026-05-10",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=4)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-EQ-401?name=Tektronix+Oscilloscope&loc=Engineering+Annex-Lab+105"
        },
        {
            "asset_id": "AST-EQ-502",
            "name": "Eppendorf High-Speed Refrigerated Centrifuge",
            "category": "LAB_EQUIPMENT",
            "building": "Science & Research Wing",
            "room_number": "Bio-Tech Lab 401",
            "department": "Biotechnology",
            "condition": "EXCELLENT",
            "install_date": "2024-11-05",
            "last_serviced_date": "2026-09-22",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=70)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-EQ-502?name=Eppendorf+Centrifuge&loc=Science+Wing-Bio-Tech+Lab+401"
        },
        {
            "asset_id": "AST-PRN-001",
            "name": "Canon imageRUNNER ADVANCE Heavy-Duty Multifunction Printer",
            "category": "PRINTER",
            "building": "Main Academic Block",
            "room_number": "Admin Ground Floor",
            "department": "Administration",
            "condition": "GOOD",
            "install_date": "2023-06-25",
            "last_serviced_date": "2026-09-28",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=25)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-PRN-001?name=Canon+imageRUNNER+Printer&loc=Main+Academic+Block-Admin+Ground"
        },
        {
            "asset_id": "AST-EL-108",
            "name": "Schneider Electric 3-Phase Main Distribution Board",
            "category": "ELECTRICAL",
            "building": "Main Academic Block",
            "room_number": "Electrical Room B1",
            "department": "Central Electrical",
            "condition": "GOOD",
            "install_date": "2021-10-10",
            "last_serviced_date": "2026-08-15",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=18)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-EL-108?name=Schneider+Main+DB&loc=Main+Academic+Block-Electrical+Room+B1"
        },
        {
            "asset_id": "AST-LH-101",
            "name": "Smart Classroom 101 Podium & Audio Setup",
            "category": "FURNITURE",
            "building": "Main Academic Block",
            "room_number": "LH-101",
            "department": "Academic Affairs",
            "condition": "FAIR",
            "install_date": "2023-01-20",
            "last_serviced_date": "2026-07-20",
            "next_maintenance_date": (datetime.utcnow() + timedelta(days=8)).strftime("%Y-%m-%d"),
            "qr_data": "campuspilot://asset/AST-LH-101?name=LH-101+Smart+Podium&loc=Main+Academic+Block-LH-101"
        }
    ]

    for item in assets_data:
        asset_obj = MaintenanceAsset(**item)
        db.add(asset_obj)
    db.commit()

    # 2. Complaints
    complaints_data = [
        {
            "ticket_id": "TKT-2026-1042",
            "asset_id": "AST-AC-101",
            "user_id": faculty_id,
            "reporter_name": "Dr. Ramesh Sharma",
            "reporter_role": "FACULTY",
            "title": "Water condensation dripping from AC indoor unit near faculty podium",
            "description": "During today's 10 AM lecture, water started dripping steadily from the right louvre of the Daikin AC right above the presentation desk. Switched it off to prevent electrical contact.",
            "category": "HVAC",
            "priority": "HIGH",
            "status": "IN_PROGRESS",
            "assigned_to": "Suresh Patil (HVAC Specialist)",
            "repair_notes": "Technician inspected drain tray. Drain hose is clogged with biofilm; currently clearing using nitrogen flush."
        },
        {
            "ticket_id": "TKT-2026-1043",
            "asset_id": "AST-PRJ-204",
            "user_id": student_id,
            "reporter_name": "Rahul Verma",
            "reporter_role": "STUDENT",
            "title": "Projector lamp flickering with thermal cutoff warning in Audi-1",
            "description": "Projector shut off twice in 30 minutes with flashing amber LED indicating overheating lamp error. Fans appear loud and obstructed.",
            "category": "PROJECTOR",
            "priority": "HIGH",
            "status": "ASSIGNED",
            "assigned_to": "Ramesh V (AV Tech Lead)",
            "repair_notes": "Assigned to AV lead for lamp hour check and intake filter replacement."
        },
        {
            "ticket_id": "TKT-2026-1044",
            "asset_id": "AST-EQ-401",
            "user_id": student_id,
            "reporter_name": "Jagruti Thakare",
            "reporter_role": "STUDENT",
            "title": "Oscilloscope Channel 2 showing 50Hz DC offset and voltage calibration drift",
            "description": "When measuring circuit pulse outputs in Lab 105, Channel 2 consistently registers +1.2V offset even with probe grounded. Hardware zero-null calibration failed.",
            "category": "LAB_EQUIPMENT",
            "priority": "MEDIUM",
            "status": "SUBMITTED",
            "assigned_to": None,
            "repair_notes": None
        },
        {
            "ticket_id": "TKT-2026-1045",
            "asset_id": "AST-PC-310",
            "user_id": student_id,
            "reporter_name": "Ananya Roy",
            "reporter_role": "STUDENT",
            "title": "Workstation 14 continuous BSOD crash on startup (Memory Management Error)",
            "description": "System crashes immediately during CUDA driver initialization with blue screen MEMORY_MANAGEMENT stop code.",
            "category": "COMPUTER",
            "priority": "HIGH",
            "status": "RESOLVED",
            "assigned_to": "Dinesh K (Systems Admin)",
            "repair_notes": "Swapped secondary DDR5 16GB module. Passed 4-pass MemTest86 diagnostic without errors.",
            "resolution_details": "Replaced failing DDR5 module under vendor warranty. Restored system to full CUDA benchmark health.",
            "downtime_hours": 3.5,
            "resolved_at": datetime.utcnow() - timedelta(days=2)
        },
        {
            "ticket_id": "TKT-2026-1046",
            "asset_id": "AST-PRN-001",
            "user_id": admin_id,
            "reporter_name": "Campus Administrator",
            "reporter_role": "ADMIN",
            "title": "Frequent paper jams and longitudinal toner streak on duplex output",
            "description": "Tray 2 pickup rollers slipping; dark longitudinal toner smudge across official letterhead prints.",
            "category": "PRINTER",
            "priority": "LOW",
            "status": "RESOLVED",
            "assigned_to": "Canon Onsite Support",
            "repair_notes": "Replaced transfer roller assembly and installed new high-yield black toner cartridge.",
            "resolution_details": "Roller set replaced, optical mirrors cleaned, test duplex print verified clean.",
            "downtime_hours": 1.5,
            "resolved_at": datetime.utcnow() - timedelta(days=5)
        },
        {
            "ticket_id": "TKT-2026-1047",
            "asset_id": "AST-AC-101",
            "user_id": faculty_id,
            "reporter_name": "Dr. Ramesh Sharma",
            "reporter_role": "FACULTY",
            "title": "Compressor trips circuit breaker during afternoon peak temperature",
            "description": "AC tripped the local MCB twice when ambient room temperature crossed 32°C. Overload relay tripping.",
            "category": "HVAC",
            "priority": "CRITICAL",
            "status": "ON_HOLD",
            "assigned_to": "Suresh Patil (HVAC Specialist)",
            "repair_notes": "Capacitor rating degraded from 55uF to 28uF. Spare dual-run capacitor ordered; delivery expected tomorrow morning."
        },
        {
            "ticket_id": "TKT-2026-1048",
            "asset_id": "AST-LH-101",
            "user_id": student_id,
            "reporter_name": "Rahul Verma",
            "reporter_role": "STUDENT",
            "title": "Exposed switch wiring behind Bench 6 posing electric hazard",
            "description": "Plastic gang box faceplate cracked open; exposed live terminals visible right behind the student seat.",
            "category": "ELECTRICAL",
            "priority": "CRITICAL",
            "status": "IN_PROGRESS",
            "assigned_to": "Manoj Gaikwad (Chief Electrician)",
            "repair_notes": "Power isolated on circuit 4. Replacing gang box, installing modular polycarbonate safety plate."
        },
        {
            "ticket_id": "TKT-2026-1049",
            "asset_id": None,
            "user_id": student_id,
            "reporter_name": "Priya Nair",
            "reporter_role": "STUDENT",
            "title": "Washroom faucet continuous leakage causing water accumulation",
            "description": "Tap 3 in 2nd floor restrooms does not turn off completely, wasting water and creating slippery floor hazard.",
            "category": "PLUMBING",
            "priority": "MEDIUM",
            "status": "SUBMITTED",
            "assigned_to": None,
            "repair_notes": None
        }
    ]

    for item in complaints_data:
        complaint = MaintenanceComplaint(**item)
        db.add(complaint)
        db.commit()
        db.refresh(complaint)

        # Add status history
        hist = MaintenanceStatusHistory(
            complaint_id=complaint.id,
            previous_status="NONE",
            new_status="SUBMITTED",
            changed_by=complaint.reporter_name,
            note="Ticket registered in smart maintenance system."
        )
        db.add(hist)

        if complaint.status != "SUBMITTED":
            hist2 = MaintenanceStatusHistory(
                complaint_id=complaint.id,
                previous_status="SUBMITTED",
                new_status=complaint.status,
                changed_by=complaint.assigned_to or "Admin Staff",
                note=complaint.repair_notes or f"Updated status to {complaint.status}"
            )
            db.add(hist2)
        db.commit()

    # 3. Preventive Logs
    logs_data = [
        {
            "asset_id": "AST-AC-101",
            "service_type": "PREVENTIVE",
            "technician": "Suresh Patil (HVAC Specialist)",
            "findings": "Dust accumulation on condenser coil; refrigerant pressure at 62 PSI (normal).",
            "actions_taken": "High-pressure chemical jet cleaning of condenser and blower wheel.",
            "condition_after": "GOOD",
            "next_scheduled_date": (datetime.utcnow() + timedelta(days=90)).strftime("%Y-%m-%d")
        },
        {
            "asset_id": "AST-PRJ-204",
            "service_type": "INSPECTION",
            "technician": "Ramesh V (AV Tech Lead)",
            "findings": "Lamp operating hours at 3,840 hrs (rated 4,000 hrs). High thermal resistance.",
            "actions_taken": "Cleaned air intake mesh, reset maintenance warning timer, flagged for lamp module replacement.",
            "condition_after": "POOR",
            "next_scheduled_date": (datetime.utcnow() + timedelta(days=14)).strftime("%Y-%m-%d")
        },
        {
            "asset_id": "AST-EQ-401",
            "service_type": "CALIBRATION",
            "technician": "Tektronix Certified Engineer",
            "findings": "Annual NIST-traceable calibration check completed.",
            "actions_taken": "Adjusted internal reference voltage standard and zero-level baselines.",
            "condition_after": "GOOD",
            "next_scheduled_date": (datetime.utcnow() + timedelta(days=180)).strftime("%Y-%m-%d")
        }
    ]

    for item in logs_data:
        log_obj = MaintenanceLog(**item)
        db.add(log_obj)
    db.commit()

    db.close()
    print("Smart maintenance data successfully seeded!")


if __name__ == "__main__":
    seed_maintenance_data()
