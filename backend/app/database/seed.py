from datetime import datetime, time, timedelta
from app.database.connection import SessionLocal, Base, engine, init_db
from app.models import (
    User, Department, StudentProfile, FacultyProfile, Skill, StudentSkill,
    Course, CourseEnrollment, CampusEvent,
    Building, Floor, Room, RoomSchedule, RoomReservation,
    LostItem, FoundItem, LostFoundMatch,
    Notice, NoticeSummary,
    Bus, BusRoute, BusStop,
    StudySpot,
    Team, TeamRequirement, TeamMember,
    CampusLocation, NavigationNode, NavigationEdge,
    EmergencyContact, Notification
)
from app.auth.security import get_password_hash
from app.services.ai_matching import compute_match_score


def seed_courses_and_events(db):
    """Idempotently seed courses, enrollments, and upcoming campus events."""
    if db.query(Course).count() == 0:
        dept_cs = db.query(Department).filter(Department.code == "CSE").first()
        dept_it = db.query(Department).filter(Department.code == "IT").first()
        dept_ece = db.query(Department).filter(Department.code == "ECE").first()
        fac_sharma = db.query(User).filter(User.email == "sharma@campus.edu").first()
        fac_gupta = db.query(User).filter(User.email == "gupta@campus.edu").first()
        stud_rahul = db.query(User).filter(User.email == "rahul@campus.edu").first()
        stud_priya = db.query(User).filter(User.email == "priya@campus.edu").first()
        stud_amit = db.query(User).filter(User.email == "amit@campus.edu").first()
        stud_sneha = db.query(User).filter(User.email == "sneha@campus.edu").first()

        c_ai = Course(
            code="CS601",
            title="Artificial Intelligence & Machine Learning",
            description="Core ML algorithms, neural networks, and smart campus AI applications.",
            department_id=dept_cs.id if dept_cs else None,
            faculty_id=fac_sharma.id if fac_sharma else None,
            semester=6,
            credits=4,
            schedule_info="Mon / Wed / Fri • 10:00 AM - 11:00 AM",
            room_code="A-204",
        )
        c_ds = Course(
            code="CS602",
            title="Distributed Systems & Cloud Architecture",
            description="Fault-tolerant services, consensus protocols, and cloud deployments.",
            department_id=dept_cs.id if dept_cs else None,
            faculty_id=fac_sharma.id if fac_sharma else None,
            semester=6,
            credits=4,
            schedule_info="Tue / Thu • 11:30 AM - 01:00 PM",
            room_code="A-301",
        )
        c_web = Course(
            code="IT601",
            title="Full-Stack Web Engineering",
            description="React, FastAPI, WebSockets, and PostgreSQL production architectures.",
            department_id=dept_it.id if dept_it else None,
            faculty_id=fac_gupta.id if fac_gupta else None,
            semester=6,
            credits=3,
            schedule_info="Mon / Thu • 02:00 PM - 03:30 PM",
            room_code="B-105",
        )
        c_iot = Course(
            code="EC402",
            title="Embedded AI & IoT Systems",
            description="Edge inference, sensor networks, and smart campus telemetry.",
            department_id=dept_ece.id if dept_ece else None,
            faculty_id=fac_gupta.id if fac_gupta else None,
            semester=4,
            credits=3,
            schedule_info="Wed / Fri • 03:00 PM - 04:30 PM",
            room_code="C-102",
        )
        db.add_all([c_ai, c_ds, c_web, c_iot])
        db.commit()

        enrollments = []
        for student in [stud_rahul, stud_priya]:
            if student:
                enrollments.extend([
                    CourseEnrollment(course_id=c_ai.id, student_id=student.id),
                    CourseEnrollment(course_id=c_ds.id, student_id=student.id),
                    CourseEnrollment(course_id=c_web.id, student_id=student.id),
                ])
        if stud_amit:
            enrollments.extend([
                CourseEnrollment(course_id=c_web.id, student_id=stud_amit.id),
                CourseEnrollment(course_id=c_ds.id, student_id=stud_amit.id),
            ])
        if stud_sneha:
            enrollments.append(CourseEnrollment(course_id=c_iot.id, student_id=stud_sneha.id))
        if enrollments:
            db.add_all(enrollments)
            db.commit()

    if db.query(CampusEvent).count() == 0:
        dept_cs = db.query(Department).filter(Department.code == "CSE").first()
        fac_sharma = db.query(User).filter(User.email == "sharma@campus.edu").first()
        admin_user = db.query(User).filter(User.email == "admin@campus.edu").first()
        c_ai = db.query(Course).filter(Course.code == "CS601").first()
        now = datetime.utcnow()

        events = [
            CampusEvent(
                title="Workshop on Web Development & Realtime APIs",
                description="Hands-on session on FastAPI WebSockets, React dashboards, and Supabase PostgreSQL.",
                event_type="WORKSHOP",
                event_date=now + timedelta(days=2, hours=3),
                end_date=now + timedelta(days=2, hours=5),
                registration_deadline=now + timedelta(days=1, hours=12),
                venue="Seminar Hall A",
                department_id=dept_cs.id if dept_cs else None,
                organizer_id=fac_sharma.id if fac_sharma else None,
                target_audience="ALL",
            ),
            CampusEvent(
                title="CS601 AI Lab Project Submission Deadline",
                description="Final model evaluation report, notebook, and GitHub link submission for CS601.",
                event_type="DEADLINE",
                event_date=now + timedelta(days=4, hours=6),
                registration_deadline=now + timedelta(days=4, hours=6),
                venue="Online LMS & Room A-204",
                department_id=dept_cs.id if dept_cs else None,
                course_id=c_ai.id if c_ai else None,
                organizer_id=fac_sharma.id if fac_sharma else None,
                target_audience="CSE",
            ),
            CampusEvent(
                title="CampusPilot Hackathon - TechFest 2026",
                description="24-hour inter-department innovation challenge in AI, Robotics, and Campus Tech.",
                event_type="HACKATHON",
                event_date=now + timedelta(days=7),
                end_date=now + timedelta(days=8),
                registration_deadline=now + timedelta(days=5),
                venue="Grand University Auditorium",
                organizer_id=admin_user.id if admin_user else None,
                target_audience="ALL",
            ),
            CampusEvent(
                title="Placement Drive - TechCorp & CloudScale",
                description="Pre-placement talk and technical screening for final & pre-final year students.",
                event_type="PLACEMENT",
                event_date=now + timedelta(days=11, hours=2),
                registration_deadline=now + timedelta(days=9),
                venue="Main Auditorium",
                organizer_id=admin_user.id if admin_user else None,
                target_audience="STUDENT",
            ),
        ]
        db.add_all(events)
        db.commit()


def seed_database():
    # Ensure tables and columns are created
    init_db()
    db = SessionLocal()

    # Check if database is already seeded
    if db.query(User).filter(User.email == "admin@campus.edu").first():
        seed_courses_and_events(db)
        print("Database already seeded (courses/events verified).")
        db.close()
        return

    print("Seeding database with realistic smart-campus data...")

    # 1. Departments
    dept_cs = Department(code="CSE", name="Computer Science & Engineering", description="Department of Computer Science & Engineering")
    dept_it = Department(code="IT", name="Information Technology", description="Department of Information Technology")
    dept_ece = Department(code="ECE", name="Electronics & Communication", description="Department of Electronics & Communication")
    dept_mech = Department(code="MECH", name="Mechanical Engineering", description="Department of Mechanical Engineering")
    dept_mgmt = Department(code="MGMT", name="Management Studies", description="Department of Management Studies")
    db.add_all([dept_cs, dept_it, dept_ece, dept_mech, dept_mgmt])
    db.commit()

    # 2. Skills
    skills_data = [
        ("Python", "AI/ML"), ("Machine Learning", "AI/ML"), ("Deep Learning", "AI/ML"),
        ("React", "Web"), ("Tailwind CSS", "Web"), ("Node.js", "Web"),
        ("PostgreSQL", "Database"), ("Docker", "DevOps"), ("UI/UX Design", "Design"),
        ("Figma", "Design"), ("IoT", "Hardware"), ("Embedded Systems", "Hardware")
    ]
    skill_objs = {}
    for name, cat in skills_data:
        s = Skill(name=name, category=cat)
        db.add(s)
        skill_objs[name] = s
    db.commit()

    # 3. Users
    # Admin
    admin_user = User(
        email="admin@campus.edu",
        hashed_password=get_password_hash("Admin@123"),
        full_name="Campus Administrator",
        role="ADMIN",
        phone="+91 98000 00001",
        avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"
    )
    db.add(admin_user)

    # Faculty 1 (Dr. Ramesh Sharma)
    fac_sharma = User(
        email="sharma@campus.edu",
        hashed_password=get_password_hash("Faculty@123"),
        full_name="Dr. Ramesh Sharma",
        role="FACULTY",
        phone="+91 98000 00002",
        department_id=dept_cs.id,
        avatar_url="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"
    )
    db.add(fac_sharma)

    # Faculty 2 (Prof. Sunita Gupta)
    fac_gupta = User(
        email="gupta@campus.edu",
        hashed_password=get_password_hash("Faculty@123"),
        full_name="Prof. Sunita Gupta",
        role="FACULTY",
        phone="+91 98000 00003",
        department_id=dept_it.id,
        avatar_url="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150"
    )
    db.add(fac_gupta)

    # Student 1 (Rahul Verma)
    stud_rahul = User(
        email="rahul@campus.edu",
        hashed_password=get_password_hash("Student@123"),
        full_name="Rahul Verma",
        role="STUDENT",
        phone="+91 98000 11001",
        department_id=dept_cs.id,
        avatar_url="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150"
    )
    db.add(stud_rahul)

    # Student 2 (Priya Patel)
    stud_priya = User(
        email="priya@campus.edu",
        hashed_password=get_password_hash("Student@123"),
        full_name="Priya Patel",
        role="STUDENT",
        phone="+91 98000 11002",
        department_id=dept_cs.id,
        avatar_url="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150"
    )
    db.add(stud_priya)

    # Student 3 (Amit Kumar)
    stud_amit = User(
        email="amit@campus.edu",
        hashed_password=get_password_hash("Student@123"),
        full_name="Amit Kumar",
        role="STUDENT",
        phone="+91 98000 11003",
        department_id=dept_it.id,
        avatar_url="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150"
    )
    db.add(stud_amit)

    # Student 4 (Sneha Roy)
    stud_sneha = User(
        email="sneha@campus.edu",
        hashed_password=get_password_hash("Student@123"),
        full_name="Sneha Roy",
        role="STUDENT",
        phone="+91 98000 11004",
        department_id=dept_ece.id,
        avatar_url="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150"
    )
    db.add(stud_sneha)
    db.commit()

    # Faculty Profiles
    prof_sharma = FacultyProfile(
        user_id=fac_sharma.id,
        department_id=dept_cs.id,
        designation="Professor & HOD",
        cabin_location="Science Block, Room A-301",
        office_hours="Mon-Thu 02:00 PM - 04:00 PM"
    )
    prof_gupta = FacultyProfile(
        user_id=fac_gupta.id,
        department_id=dept_it.id,
        designation="Associate Professor",
        cabin_location="Academic Block, Room B-210",
        office_hours="Tue-Fri 11:00 AM - 01:00 PM"
    )
    db.add_all([prof_sharma, prof_gupta])

    # Student Profiles
    sp_rahul = StudentProfile(
        user_id=stud_rahul.id,
        department_id=dept_cs.id,
        roll_number="CS2023041",
        semester=6,
        cgpa=8.9,
        bio="Passionate AI researcher and Full Stack developer. Building next-gen campus tech.",
        interests="Deep Learning, Web Development, Cloud Computing",
        availability="Flexible"
    )
    sp_priya = StudentProfile(
        user_id=stud_priya.id,
        department_id=dept_cs.id,
        roll_number="CS2023089",
        semester=6,
        cgpa=9.2,
        bio="Frontend architect & UI/UX enthusiast. Loving React, Tailwind, and interactive 3D.",
        interests="Frontend Architecture, Design Systems, Mobile Apps",
        availability="Immediate"
    )
    sp_amit = StudentProfile(
        user_id=stud_amit.id,
        department_id=dept_it.id,
        roll_number="IT2023015",
        semester=6,
        cgpa=8.4,
        bio="Backend systems engineer. Passionate about microservices, databases, and Docker.",
        interests="Distributed Systems, DevOps, APIs",
        availability="Flexible"
    )
    sp_sneha = StudentProfile(
        user_id=stud_sneha.id,
        department_id=dept_ece.id,
        roll_number="EC2024022",
        semester=4,
        cgpa=8.7,
        bio="Hardware & IoT enthusiast exploring AI on edge devices.",
        interests="Robotics, IoT, Python",
        availability="Weekends"
    )
    db.add_all([sp_rahul, sp_priya, sp_amit, sp_sneha])
    db.commit()

    # Assign student skills
    db.add_all([
        StudentSkill(student_id=sp_rahul.id, skill_id=skill_objs["Python"].id, proficiency_level="Advanced"),
        StudentSkill(student_id=sp_rahul.id, skill_id=skill_objs["Machine Learning"].id, proficiency_level="Advanced"),
        StudentSkill(student_id=sp_rahul.id, skill_id=skill_objs["React"].id, proficiency_level="Intermediate"),
        
        StudentSkill(student_id=sp_priya.id, skill_id=skill_objs["React"].id, proficiency_level="Advanced"),
        StudentSkill(student_id=sp_priya.id, skill_id=skill_objs["Tailwind CSS"].id, proficiency_level="Advanced"),
        StudentSkill(student_id=sp_priya.id, skill_id=skill_objs["UI/UX Design"].id, proficiency_level="Advanced"),
        StudentSkill(student_id=sp_priya.id, skill_id=skill_objs["Figma"].id, proficiency_level="Advanced"),
        
        StudentSkill(student_id=sp_amit.id, skill_id=skill_objs["Node.js"].id, proficiency_level="Advanced"),
        StudentSkill(student_id=sp_amit.id, skill_id=skill_objs["PostgreSQL"].id, proficiency_level="Advanced"),
        StudentSkill(student_id=sp_amit.id, skill_id=skill_objs["Docker"].id, proficiency_level="Intermediate"),
        
        StudentSkill(student_id=sp_sneha.id, skill_id=skill_objs["Python"].id, proficiency_level="Intermediate"),
        StudentSkill(student_id=sp_sneha.id, skill_id=skill_objs["IoT"].id, proficiency_level="Advanced"),
        StudentSkill(student_id=sp_sneha.id, skill_id=skill_objs["Embedded Systems"].id, proficiency_level="Intermediate"),
    ])
    db.commit()

    # 4. Buildings & Floors
    b_sci = Building(name="Science & Technology Complex", code="BLD-A", description="Houses Computer Science, AI Labs & Data Center", total_floors=4, latitude="19.0765", longitude="72.8785")
    b_acad = Building(name="Central Academic Block", code="BLD-B", description="Central Library, Auditorium, and Seminar Halls", total_floors=4, latitude="19.0758", longitude="72.8792")
    b_eng = Building(name="Engineering Complex", code="BLD-C", description="Mechanical, Civil, and Robotics Labs", total_floors=3, latitude="19.0772", longitude="72.8770")
    db.add_all([b_sci, b_acad, b_eng])
    db.commit()

    fl_a0 = Floor(building_id=b_sci.id, floor_number=0, name="Ground Floor")
    fl_a1 = Floor(building_id=b_sci.id, floor_number=1, name="First Floor")
    fl_a2 = Floor(building_id=b_sci.id, floor_number=2, name="Second Floor")
    fl_a3 = Floor(building_id=b_sci.id, floor_number=3, name="Third Floor")

    fl_b0 = Floor(building_id=b_acad.id, floor_number=0, name="Ground Floor")
    fl_b1 = Floor(building_id=b_acad.id, floor_number=1, name="First Floor")
    fl_b2 = Floor(building_id=b_acad.id, floor_number=2, name="Second Floor (Library)")

    db.add_all([fl_a0, fl_a1, fl_a2, fl_a3, fl_b0, fl_b1, fl_b2])
    db.commit()

    # Rooms
    r_a101 = Room(room_number="A-101", name="Foundation Lecture Hall", building_id=b_sci.id, floor_id=fl_a0.id, room_type="Classroom", capacity=60, has_projector=True, has_ac=True, has_computers=False)
    r_a204 = Room(room_number="A-204", name="AI & Robotics Research Lab", building_id=b_sci.id, floor_id=fl_a2.id, room_type="Lab", capacity=40, has_projector=True, has_ac=True, has_computers=True)
    r_a302 = Room(room_number="A-302", name="Advanced Systems Seminar Hall", building_id=b_sci.id, floor_id=fl_a3.id, room_type="Seminar Hall", capacity=100, has_projector=True, has_ac=True, has_computers=False)

    r_b105 = Room(room_number="B-105", name="Interactive Classroom 5", building_id=b_acad.id, floor_id=fl_b1.id, room_type="Classroom", capacity=75, has_projector=True, has_ac=False, has_computers=False)
    r_b201 = Room(room_number="B-201", name="Digital Knowledge Center", building_id=b_acad.id, floor_id=fl_b2.id, room_type="Lab", capacity=50, has_projector=True, has_ac=True, has_computers=True)
    r_b202 = Room(room_number="B-202", name="Executive Conference Room", building_id=b_acad.id, floor_id=fl_b2.id, room_type="Conference", capacity=25, has_projector=True, has_ac=True, has_computers=False)

    db.add_all([r_a101, r_a204, r_a302, r_b105, r_b201, r_b202])
    db.commit()

    # Room Schedules (for timetable-driven availability)
    # 0 = Monday, 1 = Tuesday ...
    now_day = datetime.now().weekday()
    sched1 = RoomSchedule(room_id=r_a101.id, day_of_week=now_day, start_time=time(10, 0), end_time=time(12, 0), subject="CS301: Algorithms & Data Structures", faculty_name="Dr. Ramesh Sharma", batch="CS-Batch-A")
    sched2 = RoomSchedule(room_id=r_a204.id, day_of_week=now_day, start_time=time(14, 0), end_time=time(16, 0), subject="CS405: Deep Learning Practicum", faculty_name="Prof. Sunita Gupta", batch="CS-Batch-B")
    sched3 = RoomSchedule(room_id=r_b105.id, day_of_week=now_day, start_time=time(9, 0), end_time=time(11, 0), subject="IT202: Database Management Systems", faculty_name="Prof. Sunita Gupta", batch="IT-Batch-A")
    db.add_all([sched1, sched2, sched3])
    db.commit()

    # 5. Lost & Found Items with AI match
    today_str = datetime.now().strftime("%Y-%m-%d")
    lost_wallet = LostItem(
        user_id=stud_rahul.id,
        title="Black Leather Tommy Hilfiger Wallet",
        description="Lost my black leather wallet containing college ID card and metro card. Lost around 2nd floor library reading area.",
        category="ID Card/Wallet",
        color="Black",
        location="Central Library 2nd Floor",
        date_lost=today_str,
        time_lost="11:30 AM",
        image_url="https://images.unsplash.com/photo-1627123424574-724758594e93?w=300",
        status="OPEN"
    )
    db.add(lost_wallet)
    db.commit()

    found_wallet = FoundItem(
        user_id=stud_priya.id,
        title="Black Leather Wallet with Student ID",
        description="Found a black leather wallet on a study desk on the 2nd floor of Central Library. Has student ID card inside.",
        category="ID Card/Wallet",
        color="Black",
        location="Central Library 2nd Floor Study Desks",
        date_found=today_str,
        time_found="12:15 PM",
        image_url="https://images.unsplash.com/photo-1627123424574-724758594e93?w=300",
        current_storage_location="Central Library Desk & Security Desk Gate 1",
        status="OPEN"
    )
    db.add(found_wallet)
    db.commit()

    # Compute and record match
    score, reasons = compute_match_score(lost_wallet, found_wallet)
    match_entry = LostFoundMatch(
        lost_item_id=lost_wallet.id,
        found_item_id=found_wallet.id,
        match_score=score,
        match_reasons="; ".join(reasons),
        status="POTENTIAL"
    )
    db.add(match_entry)
    db.commit()

    # 6. Notices with AI Summaries
    n1 = Notice(
        title="Campus Hackathon 2026: Smart Sustainable Cities",
        content="""All 3rd and 4th year engineering students are cordially invited to participate in the National Smart Campus Hackathon 2026.
Event Date: 24 October 2026.
Time: 09:00 AM onwards.
Venue: Seminar Hall, Science & Technology Complex (Room A-302).
Registration Deadline: Register before 18 October 2026.
Teams must consist of 3-4 students. Cash prizes worth Rs. 1,00,000 to be won.
Action Required: Fill out the online registration form through the student portal before the deadline.""",
        publisher_id=fac_sharma.id,
        department_id=dept_cs.id,
        target_audience="Third and Final Year Students",
        priority="IMPORTANT",
        is_published=True
    )
    db.add(n1)
    db.commit()

    ns1 = NoticeSummary(
        notice_id=n1.id,
        extracted_title="Campus Hackathon 2026: Smart Sustainable Cities",
        summary="National Smart Campus Hackathon inviting teams of 3-4 students to innovate for cash prizes up to Rs. 1,00,000.",
        event_date="24 October 2026",
        event_time="09:00 AM",
        venue="Seminar Hall, Science Block (Room A-302)",
        deadline="18 October 2026",
        target_audience="Third and Final Year Students",
        required_action="Fill out the online registration form through the student portal before 18 October.",
        raw_extracted_text=n1.content
    )
    db.add(ns1)

    n2 = Notice(
        title="Mid-Semester Examination Schedule Announcement",
        content="""The examination committee hereby notifies all enrolled undergraduate students that Mid-Semester Examinations will commence from 15 November 2026.
Timings: Morning session 10:00 AM - 12:00 PM, Afternoon session 02:00 PM - 04:00 PM.
Venue: Respective assigned lecture halls in Central Academic Block.
Action Required: Students must carry their valid physical Campus ID cards into exam halls. Hall tickets will be released on 10 November.""",
        publisher_id=admin_user.id,
        department_id=dept_cs.id,
        target_audience="ALL",
        priority="NORMAL",
        is_published=True
    )
    db.add(n2)
    db.commit()

    ns2 = NoticeSummary(
        notice_id=n2.id,
        extracted_title="Mid-Semester Examination Schedule Announcement",
        summary="Mid-Semester Examinations begin November 15 across designated lecture halls with mandatory ID card check.",
        event_date="15 November 2026",
        event_time="10:00 AM & 02:00 PM",
        venue="Central Academic Block Lecture Halls",
        deadline="10 November (Hall Tickets Release)",
        target_audience="All Undergraduate Students",
        required_action="Carry physical Campus ID card. Download hall tickets after 10 November.",
        raw_extracted_text=n2.content
    )
    db.add(ns2)
    db.commit()

    # 7. Buses, Routes & Stops
    bus1 = Bus(bus_number="BUS-04", driver_name="Harish Verma", driver_phone="+91 98111 22334", capacity=52, status="ON_ROUTE", current_location_note="Approaching Science Block Stop")
    bus2 = Bus(bus_number="BUS-09", driver_name="Satish Patil", driver_phone="+91 98111 22335", capacity=48, status="SCHEDULED", current_location_note="At Metro Terminal Stand")
    db.add_all([bus1, bus2])
    db.commit()

    route1 = BusRoute(
        bus_id=bus1.id,
        route_name="North Metro Line Express",
        route_code="R-1",
        start_point="City Central Metro Station",
        end_point="Campus Main Terminal",
        morning_departure="07:45 AM",
        evening_departure="05:30 PM",
        description="Daily morning and evening shuttle connecting City Metro directly to campus."
    )
    db.add(route1)
    db.commit()

    db.add_all([
        BusStop(route_id=route1.id, stop_name="City Central Metro Station", stop_order=1, pickup_time="07:45 AM", drop_time="06:15 PM", landmark="Metro Exit Gate 3"),
        BusStop(route_id=route1.id, stop_name="Green Avenue Junction", stop_order=2, pickup_time="08:05 AM", drop_time="05:55 PM", landmark="Near City Hospital"),
        BusStop(route_id=route1.id, stop_name="Campus Main Gate", stop_order=3, pickup_time="08:25 AM", drop_time="05:35 PM", landmark="Gate 1 Security Post"),
        BusStop(route_id=route1.id, stop_name="Science & Tech Block Stand", stop_order=4, pickup_time="08:35 AM", drop_time="05:30 PM", landmark="Building A Porch")
    ])
    db.commit()

    # 8. Study Spots
    db.add_all([
        StudySpot(
            name="Central Library 2nd Floor Silent Zone",
            building_id=b_acad.id,
            location_details="Central Academic Block, Floor 2, North Wing",
            capacity=45,
            noise_level="SILENT",
            has_wifi=True,
            has_charging=True,
            has_computers=True,
            is_available=True,
            crowd_status="LOW",
            best_for="Intensive Exam Prep & Solo Research",
            description="Equipped with ergonomic desk partitions, 100 Mbps Wi-Fi, and individual power plugs."
        ),
        StudySpot(
            name="AI Innovation Lounge Co-Working Space",
            building_id=b_sci.id,
            location_details="Science Complex, Ground Floor, East Wing",
            capacity=35,
            noise_level="QUIET",
            has_wifi=True,
            has_charging=True,
            has_computers=False,
            is_available=True,
            crowd_status="MODERATE",
            best_for="Collaborative Coding & Group Discussions",
            description="Whiteboard walls, breakout seating, high-speed campus Wi-Fi, and cafeteria access."
        ),
        StudySpot(
            name="Botanical Garden Open Air Reading Pavilion",
            building_id=None,
            location_details="Near Cafeteria & South Sports Ground",
            capacity=25,
            noise_level="MODERATE",
            has_wifi=True,
            has_charging=False,
            has_computers=False,
            is_available=True,
            crowd_status="LOW",
            best_for="Casual Reading & Refreshment",
            description="Shaded open gazebo surrounded by greenery with stable outdoor Wi-Fi."
        )
    ])
    db.commit()

    # 9. Teams for AI Team Builder
    team1 = Team(
        title="AI Campus Companion Project",
        description="Building an automated intelligent campus platform with React, Python, and Machine Learning.",
        creator_id=stud_rahul.id,
        department_id=dept_cs.id,
        status="OPEN"
    )
    db.add(team1)
    db.commit()

    db.add(TeamRequirement(
        team_id=team1.id,
        required_skills="React, Tailwind CSS, UI/UX Design",
        preferred_experience="Intermediate",
        preferred_department="Computer Science & Engineering",
        target_semester=6,
        spots_available=2
    ))
    db.add(TeamMember(
        team_id=team1.id,
        user_id=stud_rahul.id,
        role_in_team="Team Lead / AI Backend",
        status="ACCEPTED"
    ))
    db.commit()

    # 10. Campus Locations & Navigation Graph (for Dijkstra & Leaflet)
    # Campus coordinates around 19.0760, 72.8777 (Mumbai/Pune educational hub scale)
    loc_gate = CampusLocation(name="Main Campus Gate 1", category="GATE", latitude=19.0750, longitude=72.8770, description="Primary campus entrance with 24/7 security checkpoint and bus terminal.")
    loc_lawn = CampusLocation(name="Central Quad & Fountain Lawn", category="PARKING", latitude=19.0758, longitude=72.8778, description="Lush central gathering space between academic blocks.")
    loc_sci = CampusLocation(name="Science & Tech Complex", category="BUILDING", latitude=19.0765, longitude=72.8785, description="Main tech hub containing computer science, AI laboratories, and seminar halls.", building_id=b_sci.id)
    loc_acad = CampusLocation(name="Central Academic Block & Library", category="LIBRARY", latitude=19.0758, longitude=72.8795, description="Central Library, administration offices, and dean's office.", building_id=b_acad.id)
    loc_cafe = CampusLocation(name="Student Cafeteria & Garden Hub", category="CANTEEN", latitude=19.0745, longitude=72.8788, description="Multi-cuisine campus dining, coffee shop, and open seating.")
    loc_audi = CampusLocation(name="Grand University Auditorium", category="AUDITORIUM", latitude=19.0772, longitude=72.8798, description="1,500 seater state-of-the-art auditorium for annual convocations and tech symposiums.")
    db.add_all([loc_gate, loc_lawn, loc_sci, loc_acad, loc_cafe, loc_audi])
    db.commit()

    # Navigation Nodes
    n_gate = NavigationNode(name="Main Campus Gate 1", node_type="OUTDOOR", latitude=19.0750, longitude=72.8770, floor_number=0)
    n_lawn = NavigationNode(name="Central Quad Junction", node_type="OUTDOOR", latitude=19.0758, longitude=72.8778, floor_number=0)
    n_sci_ent = NavigationNode(name="Science Complex Main Porch", node_type="ENTRANCE", latitude=19.0765, longitude=72.8785, floor_number=0, building_id=b_sci.id)
    n_sci_fl2 = NavigationNode(name="Science Block Floor 2 Lobby", node_type="CORRIDOR", latitude=19.0766, longitude=72.8786, floor_number=2, building_id=b_sci.id)
    n_room_a204 = NavigationNode(name="Room A-204 (AI Research Lab)", node_type="ROOM", latitude=19.0767, longitude=72.8787, floor_number=2, building_id=b_sci.id, room_id=r_a204.id)
    n_acad_ent = NavigationNode(name="Central Academic Block Entrance", node_type="ENTRANCE", latitude=19.0758, longitude=72.8795, floor_number=0, building_id=b_acad.id)
    n_library = NavigationNode(name="Central Library Floor 2", node_type="ROOM", latitude=19.0759, longitude=72.8796, floor_number=2, building_id=b_acad.id, room_id=r_b201.id)
    n_cafe = NavigationNode(name="Student Cafeteria Plaza", node_type="OUTDOOR", latitude=19.0745, longitude=72.8788, floor_number=0)
    db.add_all([n_gate, n_lawn, n_sci_ent, n_sci_fl2, n_room_a204, n_acad_ent, n_library, n_cafe])
    db.commit()

    # Navigation Edges (Graph paths)
    edges = [
        # Gate to Lawn
        NavigationEdge(start_node_id=n_gate.id, end_node_id=n_lawn.id, distance_meters=120.0, estimated_walking_seconds=90, edge_type="WALKWAY", is_accessible=True),
        # Lawn to Science Entrance
        NavigationEdge(start_node_id=n_lawn.id, end_node_id=n_sci_ent.id, distance_meters=110.0, estimated_walking_seconds=85, edge_type="WALKWAY", is_accessible=True),
        # Science Entrance to Floor 2
        NavigationEdge(start_node_id=n_sci_ent.id, end_node_id=n_sci_fl2.id, distance_meters=40.0, estimated_walking_seconds=45, edge_type="STAIRS", is_accessible=True),
        # Science Floor 2 to Room A204
        NavigationEdge(start_node_id=n_sci_fl2.id, end_node_id=n_room_a204.id, distance_meters=25.0, estimated_walking_seconds=20, edge_type="CORRIDOR", is_accessible=True),
        # Lawn to Academic Entrance
        NavigationEdge(start_node_id=n_lawn.id, end_node_id=n_acad_ent.id, distance_meters=140.0, estimated_walking_seconds=105, edge_type="WALKWAY", is_accessible=True),
        # Academic Entrance to Library Floor 2
        NavigationEdge(start_node_id=n_acad_ent.id, end_node_id=n_library.id, distance_meters=45.0, estimated_walking_seconds=50, edge_type="STAIRS", is_accessible=True),
        # Gate to Cafeteria
        NavigationEdge(start_node_id=n_gate.id, end_node_id=n_cafe.id, distance_meters=150.0, estimated_walking_seconds=115, edge_type="WALKWAY", is_accessible=True),
        # Cafeteria to Academic Entrance
        NavigationEdge(start_node_id=n_cafe.id, end_node_id=n_acad_ent.id, distance_meters=130.0, estimated_walking_seconds=100, edge_type="WALKWAY", is_accessible=True),
    ]
    db.add_all(edges)
    db.commit()

    # 11. Emergency Contacts
    db.add_all([
        EmergencyContact(name="Campus Security Main Control Room", role_title="Head of Security", phone_number="+91 98765 43210", alternate_phone="+91 98765 43211", category="SECURITY", location_on_campus="Security Headquarters, Main Gate 1", is_active=True, is_24_7=True, description="24/7 emergency dispatch for campus patrol and incident management."),
        EmergencyContact(name="Campus Medical Center & Ambulance", role_title="Chief Medical Officer", phone_number="+91 98765 11111", alternate_phone="+91 98765 11112", category="MEDICAL", location_on_campus="Health Center, Ground Floor Near Gate 2", is_active=True, is_24_7=True, description="Equipped with 2 on-campus ambulances, emergency trauma stabilization, and doctor on duty."),
        EmergencyContact(name="Women's Safety & Anti-Harassment Cell", role_title="Director, Student Welfare", phone_number="+91 98765 22222", alternate_phone="+91 98765 22223", category="WOMEN_SAFETY", location_on_campus="Admin Block, Room B-102", is_active=True, is_24_7=True, description="Confidential and rapid assistance cell for women's safety on campus."),
        EmergencyContact(name="Campus Fire Safety & Hazard Control", role_title="Fire Safety Officer", phone_number="+91 98765 33333", alternate_phone="+91 98765 33334", category="FIRE", location_on_campus="Engineering Complex, Utility Station", is_active=True, is_24_7=True, description="Direct line to campus rapid fire extinguishing unit.")
    ])
    db.commit()

    # 12. Smart Notifications for Rahul, Faculty, and Admin
    db.add_all([
        Notification(
            user_id=stud_rahul.id,
            sender_id=admin_user.id,
            title="Lost & Found Match Detected!",
            message=f"AI detected a {int(score)}% match for your 'Black Leather Wallet' found in Central Library!",
            notification_type="LOST_FOUND_MATCH",
            priority="IMPORTANT",
            target_type="USER",
            target_id=stud_rahul.id,
            target_label="Rahul Verma",
            link_url="/student/lost-found",
            is_read=False
        ),
        Notification(
            user_id=stud_rahul.id,
            sender_id=fac_sharma.id,
            title="New Hackathon Announcement",
            message="Campus Hackathon 2026 registration is now open! Check dates and venue.",
            notification_type="NOTICE",
            priority="IMPORTANT",
            target_type="ALL",
            target_label="ALL",
            link_url="/student/notices",
            is_read=False
        ),
        Notification(
            user_id=stud_rahul.id,
            sender_id=admin_user.id,
            title="Bus Update: Route R-1",
            message="Bus 04 is currently approaching Science Block Stop.",
            notification_type="BUS_UPDATE",
            priority="NORMAL",
            target_type="USER",
            target_id=stud_rahul.id,
            target_label="Rahul Verma",
            link_url="/student/buses",
            is_read=True
        ),
        Notification(
            user_id=fac_sharma.id,
            sender_id=admin_user.id,
            title="Mid-Semester Room Allocation Updated",
            message="Science Block Room A-204 schedule has been synced for CS601.",
            notification_type="COURSE_UPDATE",
            priority="NORMAL",
            target_type="ROLE",
            target_label="FACULTY",
            link_url="/faculty/rooms",
            is_read=False
        ),
        Notification(
            user_id=admin_user.id,
            sender_id=fac_sharma.id,
            title="System Health & Maintenance Sync",
            message="Campus maintenance audit logs and AI matching service are active.",
            notification_type="ANNOUNCEMENT",
            priority="NORMAL",
            target_type="USER",
            target_id=admin_user.id,
            target_label="Campus Administrator",
            link_url="/admin/dashboard",
            is_read=False
        ),
    ])
    db.commit()

    # 13. Courses, Enrollments & Upcoming Campus Events
    seed_courses_and_events(db)

    print("Database seeding completed successfully with all realistic models!")
    from app.database.maintenance_seed import seed_maintenance_data
    seed_maintenance_data(db)
    db.close()


if __name__ == "__main__":
    seed_database()
