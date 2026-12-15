from datetime import datetime, timedelta
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session


def _get_existing_columns(engine: Engine, table_name: str) -> set:
    inspector = inspect(engine)
    if not inspector.has_table(table_name):
        return set()
    return {col["name"] for col in inspector.get_columns(table_name)}


def _add_column_if_missing(engine: Engine, table_name: str, column_name: str, column_sql: str):
    existing = _get_existing_columns(engine, table_name)
    if existing and column_name not in existing:
        with engine.begin() as conn:
            conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_sql}"))


def run_schema_migrations(engine: Engine):
    """Idempotently add newly introduced columns to existing SQLite/SQL tables."""
    # Phase 2: Notices enhancements
    _add_column_if_missing(engine, "notices", "category", "VARCHAR(50) DEFAULT 'General'")
    _add_column_if_missing(engine, "notices", "target_group", "VARCHAR(100) DEFAULT 'ALL'")
    _add_column_if_missing(engine, "notices", "expiry_date", "DATETIME")
    _add_column_if_missing(engine, "notices", "is_archived", "BOOLEAN DEFAULT 0")
    _add_column_if_missing(engine, "notices", "attachment_name", "VARCHAR(255)")
    _add_column_if_missing(engine, "notices", "event_id", "INTEGER")

    _add_column_if_missing(engine, "notice_summaries", "eligibility", "VARCHAR(250)")
    _add_column_if_missing(engine, "notice_summaries", "key_points_json", "TEXT")

    # Phase 4: Team Builder & Student Profile enhancements (safe to add lazily too)
    _add_column_if_missing(engine, "student_profiles", "project_experience", "TEXT")
    _add_column_if_missing(engine, "teams", "category", "VARCHAR(50) DEFAULT 'Academic Project'")
    _add_column_if_missing(engine, "teams", "application_deadline", "DATETIME")
    _add_column_if_missing(engine, "teams", "event_id", "INTEGER")
    _add_column_if_missing(engine, "team_requirements", "team_size", "INTEGER DEFAULT 4")
    _add_column_if_missing(engine, "team_members", "application_message", "TEXT")


def backfill_notice_defaults(db: Session):
    """Ensure existing seeded notices have valid categories/groups and sample coverage."""
    from app.models.notice import Notice, NoticeSummary
    from app.models.user import User, Department
    from app.services.notice_parser import extract_notice_details
    import json

    notices = db.query(Notice).all()
    changed = False
    for n in notices:
        if not n.category:
            title_l = (n.title or "").lower()
            if "exam" in title_l:
                n.category = "Examination"
            elif "hackathon" in title_l or "fest" in title_l or "workshop" in title_l:
                n.category = "Events"
            elif "placement" in title_l or "recruitment" in title_l:
                n.category = "Placement"
            elif n.priority == "URGENT":
                n.category = "Urgent"
            else:
                n.category = "General"
            changed = True
        if not n.target_group:
            ta = (n.target_audience or "").lower()
            if "third" in ta or "final" in ta:
                n.target_group = "THIRD_FINAL_YEAR"
            elif "first" in ta:
                n.target_group = "FIRST_YEAR"
            elif "faculty" in ta:
                n.target_group = "FACULTY"
            else:
                n.target_group = "ALL"
            changed = True
        if n.is_archived is None:
            n.is_archived = False
            changed = True
        if n.expiry_date is None and not n.is_archived:
            n.expiry_date = datetime.utcnow() + timedelta(days=45)
            changed = True

    if changed:
        db.commit()

    # Add rich sample notices across categories if only the initial 2 exist
    if db.query(Notice).count() <= 2:
        admin = db.query(User).filter(User.role == "ADMIN").first()
        faculty = db.query(User).filter(User.role == "FACULTY").first()
        cs_dept = db.query(Department).filter(Department.code == "CSE").first()
        it_dept = db.query(Department).filter(Department.code == "IT").first()
        now = datetime.utcnow()

        extra_notices = [
            {
                "title": "Campus Placement Drive 2026: TCS Digital & Cloud Roles",
                "content": (
                    "Training & Placement Cell invites eligible B.Tech/BE Third and Final Year students from CSE and IT departments "
                    "for the upcoming TCS Digital Recruitment Drive.\n"
                    "Event Date: 28 December 2026.\n"
                    "Time: 09:30 AM.\n"
                    "Venue: Grand University Auditorium.\n"
                    "Eligibility: Minimum 7.5 CGPA with no active backlogs.\n"
                    "Registration Deadline: Apply before 22 December 2026.\n"
                    "Action Required: Upload your updated resume on the Placement Portal and carry 2 passport photographs."
                ),
                "category": "Placement",
                "priority": "IMPORTANT",
                "target_audience": "Third and Final Year Students",
                "target_group": "THIRD_FINAL_YEAR",
                "department_id": cs_dept.id if cs_dept else None,
                "publisher_id": admin.id if admin else None,
                "expiry_date": now + timedelta(days=30),
            },
            {
                "title": "Urgent: Server Maintenance & Lab A-204 Access Window",
                "content": (
                    "The IT Infrastructure Office announces scheduled GPU cluster maintenance in Room A-204 (AI & Robotics Research Lab).\n"
                    "Date: 10 December 2026.\n"
                    "Time: 01:00 PM to 04:00 PM.\n"
                    "Venue: Science & Technology Complex, Room A-204.\n"
                    "Action Required: Save all active notebooks and log out of shared workstations before 12:45 PM."
                ),
                "category": "Urgent",
                "priority": "URGENT",
                "target_audience": "All Students & Faculty",
                "target_group": "ALL",
                "department_id": None,
                "publisher_id": admin.id if admin else None,
                "expiry_date": now + timedelta(days=15),
            },
            {
                "title": "Academic Calendar Update: Mini-Project Synopsis Submission",
                "content": (
                    "Department of Information Technology notifies all 3rd Year students regarding Semester 6 Mini-Project Synopsis Submission.\n"
                    "Deadline: Submit by 19 December 2026.\n"
                    "Venue: Academic Block, Room B-210 (Prof. Sunita Gupta).\n"
                    "Eligibility: All 6th Semester IT students.\n"
                    "Action Required: Submit signed team synopsis form with member roll numbers and tech stack."
                ),
                "category": "Academic",
                "priority": "NORMAL",
                "target_audience": "Third Year IT Students",
                "target_group": "THIRD_YEAR",
                "department_id": it_dept.id if it_dept else None,
                "publisher_id": faculty.id if faculty else (admin.id if admin else None),
                "expiry_date": now + timedelta(days=25),
            },
        ]

        for item in extra_notices:
            exists = db.query(Notice).filter(Notice.title == item["title"]).first()
            if exists:
                continue
            notice = Notice(
                title=item["title"],
                content=item["content"],
                category=item["category"],
                priority=item["priority"],
                target_audience=item["target_audience"],
                target_group=item["target_group"],
                department_id=item["department_id"],
                publisher_id=item["publisher_id"],
                expiry_date=item["expiry_date"],
                is_published=True,
                is_archived=False,
            )
            db.add(notice)
            db.commit()
            db.refresh(notice)

            parsed = extract_notice_details(notice.content, title_hint=notice.title)
            db.add(NoticeSummary(
                notice_id=notice.id,
                extracted_title=parsed["extracted_title"],
                summary=parsed["summary"],
                event_date=parsed.get("event_date"),
                event_time=parsed.get("event_time"),
                venue=parsed.get("venue"),
                deadline=parsed.get("deadline"),
                target_audience=parsed.get("target_audience"),
                required_action=parsed.get("required_action"),
                eligibility=parsed.get("eligibility"),
                key_points_json=json.dumps(parsed.get("key_points", [])),
                raw_extracted_text=notice.content,
            ))
            db.commit()


def seed_events_defaults(db: Session):
    """Idempotently seed realistic campus events across categories and lifecycle statuses."""
    from app.models.event import Event, EventRegistration
    from app.models.notice import Notice
    from app.models.user import User, Department

    if db.query(Event).count() > 0:
        return

    admin = db.query(User).filter(User.role == "ADMIN").first()
    faculty = db.query(User).filter(User.role == "FACULTY").first()
    rahul = db.query(User).filter(User.email == "rahul@campus.edu").first()
    cs_dept = db.query(Department).filter(Department.code == "CSE").first()
    it_dept = db.query(Department).filter(Department.code == "IT").first()
    hackathon_notice = db.query(Notice).filter(Notice.title.ilike("%Hackathon%")).first()

    now = datetime.now().replace(minute=0, second=0, microsecond=0)

    sample_events = [
        Event(
            title="Smart Campus Hackathon 2026",
            description=(
                "24-hour flagship coding marathon focused on AI, Smart Campus Automation, and Sustainable Cities. "
                "Form teams of 2 to 4 students via Team Builder and pitch prototypes to industry judges."
            ),
            category="Hackathons",
            start_datetime=now + timedelta(days=6, hours=9),
            end_datetime=now + timedelta(days=7, hours=17),
            venue="Seminar Hall, Science & Technology Complex (Room A-302)",
            organizer="Computer Science & Innovation Cell",
            department_id=cs_dept.id if cs_dept else None,
            capacity=120,
            registration_deadline=now + timedelta(days=5),
            image_url="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=80",
            status="UPCOMING",
            created_by_id=faculty.id if faculty else (admin.id if admin else None),
            notice_id=hackathon_notice.id if hackathon_notice else None,
        ),
        Event(
            title="Full-Stack Web & FastAPI Workshop",
            description=(
                "Hands-on technical bootcamp covering React 19, Tailwind CSS, FastAPI REST APIs, and JWT security. "
                "Bring your laptop with Python 3.12 and Node.js installed."
            ),
            category="Workshops",
            start_datetime=now + timedelta(days=3, hours=10),
            end_datetime=now + timedelta(days=3, hours=15),
            venue="Digital Knowledge Center (Room B-201)",
            organizer="Department of Information Technology",
            department_id=it_dept.id if it_dept else None,
            capacity=50,
            registration_deadline=now + timedelta(days=2),
            image_url="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=80",
            status="UPCOMING",
            created_by_id=admin.id if admin else None,
        ),
        Event(
            title="TCS Digital & Cloud Pre-Placement Drive",
            description=(
                "Campus recruitment briefing, aptitude screening, and technical interview preparation for final-year "
                "and pre-final-year engineering students."
            ),
            category="Placement activities",
            start_datetime=now + timedelta(days=10, hours=10),
            end_datetime=now + timedelta(days=10, hours=16),
            venue="Grand University Auditorium",
            organizer="Training & Placement Cell",
            department_id=None,
            capacity=250,
            registration_deadline=now + timedelta(days=8),
            image_url="https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop&q=80",
            status="UPCOMING",
            created_by_id=admin.id if admin else None,
        ),
        Event(
            title="Annual Campus Cultural & Tech Expo",
            description=(
                "Live robotics showcases, student project booths, music performances, and inter-department competitions "
                "happening across the Central Quad."
            ),
            category="Cultural",
            start_datetime=now - timedelta(hours=1),
            end_datetime=now + timedelta(hours=5),
            venue="Central Quad & Fountain Lawn",
            organizer="Student Cultural Council",
            department_id=None,
            capacity=300,
            registration_deadline=now + timedelta(hours=4),
            image_url="https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80",
            status="ONGOING",
            created_by_id=admin.id if admin else None,
        ),
        Event(
            title="Applied AI Research Seminar",
            description=(
                "Guest lecture by alumni AI researchers covering computer vision, graph pathfinding, and edge ML."
            ),
            category="Seminars",
            start_datetime=now - timedelta(days=5, hours=3),
            end_datetime=now - timedelta(days=5),
            venue="Seminar Hall (Room A-302)",
            organizer="CSE Research Group",
            department_id=cs_dept.id if cs_dept else None,
            capacity=80,
            image_url="https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800&auto=format&fit=crop&q=80",
            status="COMPLETED",
            created_by_id=faculty.id if faculty else None,
        ),
    ]

    db.add_all(sample_events)
    db.commit()

    if rahul:
        db.refresh(sample_events[0])
        db.add(
            EventRegistration(
                event_id=sample_events[0].id,
                user_id=rahul.id,
                status="REGISTERED",
                reminder_enabled=True,
            )
        )
        db.commit()


def seed_team_defaults(db: Session):
    """Idempotently populate project_experience on seeded students and enhance seeded teams."""
    from app.models.event import Event
    from app.models.team import Team, TeamMember, TeamRequirement
    from app.models.user import Department, StudentProfile, User

    exp_by_email = {
        "rahul@campus.edu": "Built a campus bus tracker in Python/FastAPI and an ML lost-item classifier.",
        "priya@campus.edu": "Designed responsive React + Tailwind CSS portals and Figma prototypes for college fests.",
        "amit@campus.edu": "Engineered PostgreSQL + Docker microservices for student timetable sync.",
        "sneha@campus.edu": "Created an ESP32 smart-classroom occupancy sensor pipeline in Python.",
    }
    profiles = db.query(StudentProfile).join(User).all()
    changed = False
    for sp in profiles:
        if sp.user and sp.user.email in exp_by_email and not sp.project_experience:
            sp.project_experience = exp_by_email[sp.user.email]
            changed = True

    hack_event = db.query(Event).filter(Event.category == "Hackathons").first()
    teams = db.query(Team).all()
    for t in teams:
        if not t.category:
            t.category = "Hackathon" if "hackathon" in t.title.lower() or "companion" in t.title.lower() else "Academic Project"
            changed = True
        if t.event_id is None and hack_event and "companion" in t.title.lower():
            t.event_id = hack_event.id
            changed = True
        if t.application_deadline is None:
            t.application_deadline = datetime.now() + timedelta(days=14)
            changed = True
        if t.requirements and not t.requirements.team_size:
            accepted_cnt = sum(1 for m in t.members if m.status == "ACCEPTED")
            t.requirements.team_size = max(4, accepted_cnt + (t.requirements.spots_available or 2))
            changed = True

    if changed:
        db.commit()

    # Add a second realistic project if only 1 team exists
    if db.query(Team).count() <= 1:
        priya = db.query(User).filter(User.email == "priya@campus.edu").first()
        it_dept = db.query(Department).filter(Department.code == "IT").first()
        if priya:
            t2 = Team(
                title="Smart Hackathon Energy & Attendance Dashboard",
                description="Designing an interactive React + IoT analytics team entry for the upcoming Smart Campus Hackathon 2026.",
                category="Hackathon",
                creator_id=priya.id,
                department_id=it_dept.id if it_dept else priya.department_id,
                event_id=hack_event.id if hack_event else None,
                application_deadline=datetime.now() + timedelta(days=5),
                status="OPEN",
            )
            db.add(t2)
            db.commit()
            db.refresh(t2)
            db.add(
                TeamRequirement(
                    team_id=t2.id,
                    required_skills="Python, IoT, Node.js, Machine Learning",
                    preferred_experience="Beginner to Intermediate",
                    preferred_department="Information Technology",
                    target_semester=6,
                    team_size=4,
                    spots_available=3,
                )
            )
            db.add(
                TeamMember(
                    team_id=t2.id,
                    user_id=priya.id,
                    role_in_team="UI/UX & Frontend Lead",
                    status="ACCEPTED",
                )
            )
            db.commit()
