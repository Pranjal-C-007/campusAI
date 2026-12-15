import re
from datetime import datetime
from typing import Any, Dict, List, Optional, Set
from sqlalchemy.orm import Session, joinedload

from app.models.bus import Bus, BusRoute
from app.models.event import Event
from app.models.navigation import CampusLocation, NavigationNode
from app.models.notice import Notice
from app.models.room import Building, Room
from app.models.study_spot import StudySpot
from app.models.team import Team, TeamMember
from app.models.user import Department, FacultyProfile, User
from app.routes.events import compute_event_status, sync_event_statuses
from app.routes.notices import _student_matches_notice, archive_expired_notices
from app.routes.rooms import calculate_room_status
from app.services.pathfinding import find_shortest_campus_path


def _tokens(text: str) -> Set[str]:
    stop = {
        "the", "is", "are", "was", "were", "what", "where", "when", "who", "how",
        "show", "me", "find", "tell", "about", "can", "you", "help", "to", "for",
        "in", "on", "at", "of", "and", "or", "a", "an", "my", "please", "any",
        "today", "todays", "today's", "upcoming", "coming", "up", "right", "now",
        "do", "does", "there", "here", "campus", "college", "get", "need",
    }
    words = set(re.findall(r"[a-z0-9-]+", (text or "").lower()))
    return {w for w in words if len(w) >= 2 and w not in stop}


def _add_link(links: List[Dict[str, str]], label: str, path: str):
    if not any(l["path"] == path and l["label"] == label for l in links):
        links.append({"label": label, "path": path})


def generate_assistant_reply(
    db: Session,
    user: User,
    query: str,
) -> Dict[str, Any]:
    """
    Answers campus queries strictly from live SQLite records:
    Notices, Events, Bus Information, Classrooms/Labs/Facilities,
    Departments/Faculty, Campus Navigation, Study Spots, and Team Builder.
    """
    q_raw = (query or "").strip()
    q = q_raw.lower()
    q_toks = _tokens(q_raw)

    links: List[Dict[str, str]] = []
    suggestions: List[str] = []
    sections: List[str] = []

    # Greeting / general help
    if re.fullmatch(r"(hi|hello|hey|good morning|good afternoon|good evening|help|start)[!.]*", q):
        return {
            "content": (
                f"Hello {user.full_name.split()[0]}! I am CampusPilot AI, connected to your live campus database.\n\n"
                "You can ask me about:\n"
                "• Today's & urgent campus notices\n"
                "• Upcoming or ongoing events and seat availability\n"
                "• Computer labs, classrooms, live room availability, and building locations\n"
                "• Bus routes, timings, and stops\n"
                "• Study spots, departments, faculty cabins, and project teammates"
            ),
            "links": [
                {"label": "Notices", "path": "/student/notices"},
                {"label": "Events", "path": "/student/events"},
                {"label": "Bus Information", "path": "/student/buses"},
                {"label": "Navigation", "path": "/student/navigation"},
            ],
            "suggestions": [
                "Show today's notices.",
                "What events are coming up?",
                "Where is the computer laboratory?",
                "Show bus timings.",
                "Help me find a project teammate.",
            ],
        }

    # Intent flags
    wants_notices = any(w in q for w in ["notice", "notices", "circular", "circulars", "announcement", "announcements", "exam", "deadline", "urgent"])
    wants_events = any(w in q for w in ["event", "events", "hackathon", "workshop", "seminar", "fest", "cultural", "placement", "register", "coming up"])
    wants_buses = any(w in q for w in ["bus", "buses", "shuttle", "route", "routes", "transport", "stop", "stops", "timing", "timings", "metro"])
    wants_labs_rooms = any(w in q for w in ["lab", "labs", "laboratory", "computer", "classroom", "classrooms", "room", "rooms", "auditorium", "seminar hall", "conference", "facility", "facilities", "available", "free"])
    wants_nav = any(w in q for w in ["where is", "how to reach", "how do i get", "navigate", "direction", "directions", "map", "route to", "locate", "building", "canteen", "cafeteria", "gate", "library"])
    wants_study = any(w in q for w in ["study", "quiet", "silent", "library", "wifi", "coworking"])
    wants_dept_faculty = any(w in q for w in ["department", "departments", "faculty", "professor", "hod", "cabin", "office hours", "sharma", "gupta"])
    wants_team = any(w in q for w in ["team", "teammate", "teammates", "project", "partner", "collaborate", "group"])

    # 1. Notices retrieval
    if wants_notices:
        archive_expired_notices(db)
        notices = (
            db.query(Notice)
            .options(joinedload(Notice.summary), joinedload(Notice.department))
            .filter(Notice.is_published == True, Notice.is_archived == False)
            .order_by(Notice.created_at.desc())
            .all()
        )
        visible_notices = [n for n in notices if user.role != "STUDENT" or _student_matches_notice(n, user)]

        # Score relevance if specific keywords exist
        if q_toks - {"notice", "notices", "circular", "announcement", "today", "latest", "recent"}:
            scored = []
            for n in visible_notices:
                hay = f"{n.title} {n.content} {n.category} {n.priority}".lower()
                hits = sum(1 for t in q_toks if t in hay)
                scored.append((hits, n))
            scored.sort(key=lambda x: x[0], reverse=True)
            top_matches = [n for hits, n in scored if hits > 0][:4]
            chosen_notices = top_matches or visible_notices[:4]
        else:
            chosen_notices = visible_notices[:4]

        if chosen_notices:
            lines = [f"**Active Campus Notices ({len(chosen_notices)} shown):**"]
            for n in chosen_notices:
                summary_snippet = n.summary.summary if n.summary else n.content[:110]
                dept_label = n.department.name if n.department else "All Departments"
                lines.append(
                    f"• **[{n.category} | {n.priority}] {n.title}** ({dept_label}) — {summary_snippet}"
                )
                _add_link(links, f"Notice: {n.title[:28]}", f"/student/notices/{n.id}")
            sections.append("\n".join(lines))
            _add_link(links, "All Campus Notices", "/student/notices")
            _add_link(links, "AI Summaries", "/student/summaries")
        else:
            sections.append("There are currently no active published notices matching your department or query in the database.")
            _add_link(links, "Notices Module", "/student/notices")

    # 2. Events retrieval
    if wants_events:
        sync_event_statuses(db)
        events = (
            db.query(Event)
            .options(joinedload(Event.registrations))
            .filter(Event.status.in_(["UPCOMING", "ONGOING"]))
            .order_by(Event.start_datetime.asc())
            .all()
        )
        if q_toks - {"event", "events", "upcoming", "coming"}:
            matched_ev = [
                ev for ev in events
                if any(t in f"{ev.title} {ev.description} {ev.category} {ev.venue}".lower() for t in q_toks)
            ]
            chosen_events = matched_ev[:4] if matched_ev else events[:4]
        else:
            chosen_events = events[:4]

        if chosen_events:
            lines = [f"**Upcoming & Ongoing Campus Events ({len(chosen_events)} found):**"]
            for ev in chosen_events:
                reg_count = sum(1 for r in ev.registrations if r.status == "REGISTERED")
                seats_left = max(0, ev.capacity - reg_count)
                lines.append(
                    f"• **[{ev.status}] {ev.title}** ({ev.category}) — {ev.start_datetime.strftime('%d %b %Y, %I:%M %p')} at {ev.venue} ({seats_left}/{ev.capacity} seats available)"
                )
            sections.append("\n".join(lines))
            _add_link(links, "Explore & Register in Events", "/student/events")
            if any(ev.category in ("Hackathons", "Technical") for ev in chosen_events):
                _add_link(links, "Find Hackathon Teammates", "/student/team-builder")
        else:
            sections.append("No upcoming or ongoing events are currently scheduled in the campus database.")
            _add_link(links, "Campus Events", "/student/events")

    # 3. Bus Information retrieval
    if wants_buses:
        routes = db.query(BusRoute).options(joinedload(BusRoute.bus), joinedload(BusRoute.stops)).all()
        if routes:
            matched_routes = [
                r for r in routes
                if any(
                    t in f"{r.route_name} {r.route_code} {r.start_point} {r.end_point} "
                    f"{' '.join(s.stop_name for s in r.stops)}".lower()
                    for t in q_toks
                )
            ]
            chosen_routes = matched_routes or routes
            lines = [f"**Campus Bus Routes & Timings ({len(chosen_routes)} route(s)):**"]
            for r in chosen_routes:
                bus_info = f"{r.bus.bus_number} ({r.bus.status} — {r.bus.current_location_note})" if r.bus else "Bus assigned"
                stops_str = " → ".join(f"{s.stop_name} ({s.pickup_time})" for s in r.stops[:5])
                lines.append(
                    f"• **{r.route_code}: {r.route_name}** | Morning: {r.morning_departure or 'N/A'} | Evening: {r.evening_departure or 'N/A'}\n"
                    f"  Status: {bus_info}\n"
                    f"  Stops: {stops_str or f'{r.start_point} to {r.end_point}'}"
                )
            sections.append("\n".join(lines))
            _add_link(links, "Bus Timetables & Live Status", "/student/buses")
        else:
            sections.append("No bus routes are currently registered in the campus database.")
            _add_link(links, "Bus Information", "/student/buses")

    # 4. Rooms, Classrooms, Laboratories & Facilities retrieval
    if wants_labs_rooms:
        rooms = (
            db.query(Room)
            .options(joinedload(Room.building), joinedload(Room.floor))
            .filter(Room.is_active == True)
            .all()
        )
        matched_rooms = []
        for r in rooms:
            hay = f"{r.room_number} {r.name or ''} {r.room_type} {r.building.name if r.building else ''}".lower()
            if "computer" in q or "lab" in q or "laboratory" in q:
                if r.has_computers or "lab" in (r.room_type or "").lower() or "lab" in (r.name or "").lower():
                    matched_rooms.append(r)
                    continue
            if "available" in q or "free" in q:
                st = calculate_room_status(r, db)["status"]
                if st == "AVAILABLE":
                    matched_rooms.append(r)
                    continue
            if any(t in hay for t in q_toks):
                matched_rooms.append(r)

        if not matched_rooms and ("room" in q or "classroom" in q or "facility" in q or "facilities" in q):
            matched_rooms = rooms[:6]

        if matched_rooms:
            lines = [f"**Campus Rooms & Laboratories ({len(matched_rooms)} found):**"]
            for r in matched_rooms[:6]:
                calc = calculate_room_status(r, db)
                b_name = r.building.name if r.building else "Main Campus"
                f_name = r.floor.name if r.floor else "Ground Floor"
                pc_tag = " | Computers Available" if r.has_computers else ""
                lines.append(
                    f"• **{r.room_number} – {r.name or r.room_type}** ({b_name}, {f_name}) — "
                    f"Status: **{calc['status']}** | Cap: {r.capacity}{pc_tag} ({calc['next_occupied_period']})"
                )
            sections.append("\n".join(lines))
            _add_link(links, "Check Room Availability", "/student/rooms")
            _add_link(links, "Open Campus Map", "/student/navigation")
        elif any(w in q for w in ["lab", "laboratory", "computer", "classroom", "room"]):
            sections.append("No matching laboratory or classroom was found in the campus rooms database.")
            _add_link(links, "Browse All Rooms", "/student/rooms")

    # 5. Campus Navigation & Locations (including shortest path when two points are mentioned)
    if wants_nav and not (wants_labs_rooms and not any(w in q for w in ["navigate", "direction", "directions", "get to", "from", "canteen", "cafeteria", "gate", "auditorium", "library", "building"])):
        nodes = db.query(NavigationNode).all()
        locations = db.query(CampusLocation).options(joinedload(CampusLocation.building)).all()
        buildings = db.query(Building).all()

        # Check if user asked for route "from X to Y"
        from_to = re.search(r"from\s+([a-z0-9\s-]+?)\s+to\s+([a-z0-9\s-]+)", q)
        route_added = False
        if from_to and len(nodes) >= 2:
            src_txt, dst_txt = from_to.group(1), from_to.group(2)
            src_node = next((n for n in nodes if any(t in n.name.lower() for t in _tokens(src_txt))), None)
            dst_node = next((n for n in nodes if any(t in n.name.lower() for t in _tokens(dst_txt))), None)
            if src_node and dst_node and src_node.id != dst_node.id:
                path_res = find_shortest_campus_path(db, src_node.id, dst_node.id)
                if path_res:
                    step_lines = [f"  {s['step_number']}. {s['instruction']}" for s in path_res["steps"]]
                    sections.append(
                        f"**Shortest Campus Route ({path_res['source']} → {path_res['destination']}):**\n"
                        f"Distance: {path_res['total_distance_meters']} m • Est. walk: ~{max(1, round(path_res['estimated_walking_seconds'] / 60))} min\n"
                        + "\n".join(step_lines)
                    )
                    route_added = True

        if not route_added:
            matched_locs = [
                loc for loc in locations
                if any(t in f"{loc.name} {loc.category} {loc.description or ''}".lower() for t in q_toks)
            ]
            matched_blds = [
                b for b in buildings
                if any(t in f"{b.name} {b.code} {b.description or ''}".lower() for t in q_toks)
            ]
            if matched_locs or matched_blds:
                lines = ["**Campus Locations & Buildings:**"]
                for b in matched_blds[:4]:
                    lines.append(f"• **{b.name} ({b.code})** — {b.total_floors} floors. {b.description or ''}")
                for loc in matched_locs[:4]:
                    lines.append(f"• **{loc.name}** ({loc.category}) — {loc.description or ''}")
                sections.append("\n".join(lines))
            elif wants_nav and not sections:
                lines = ["**Key Campus Locations Available for Navigation:**"]
                for loc in locations[:5]:
                    lines.append(f"• **{loc.name}** ({loc.category}) — {loc.description or ''}")
                sections.append("\n".join(lines))

        _add_link(links, "Campus Navigation & Map", "/student/navigation")

    # 6. Study Spots
    if wants_study:
        spots = db.query(StudySpot).all()
        if spots:
            lines = ["**Campus Study Spots:**"]
            for s in spots[:4]:
                lines.append(
                    f"• **{s.name}** ({s.noise_level} | Crowd: {s.crowd_status}) — {s.location_details} "
                    f"(Cap: {s.capacity}, Wi-Fi: {'Yes' if s.has_wifi else 'No'}, Charging: {'Yes' if s.has_charging else 'No'})"
                )
            sections.append("\n".join(lines))
            _add_link(links, "Study Spot Finder", "/student/study-spots")

    # 7. Departments & Faculty
    if wants_dept_faculty:
        depts = db.query(Department).all()
        faculty = (
            db.query(User)
            .options(joinedload(User.faculty_profile), joinedload(User.department))
            .filter(User.role == "FACULTY", User.is_active == True)
            .all()
        )
        lines = []
        matched_fac = [
            f for f in faculty
            if any(t in f"{f.full_name} {f.department.name if f.department else ''} {f.faculty_profile.cabin_location if f.faculty_profile else ''}".lower() for t in q_toks)
        ]
        if matched_fac or "faculty" in q or "cabin" in q or "professor" in q or "hod" in q:
            lines.append("**Faculty Contacts & Office Hours:**")
            for f in (matched_fac or faculty)[:5]:
                fp = f.faculty_profile
                lines.append(
                    f"• **{f.full_name}** ({fp.designation if fp else 'Faculty'}, {f.department.name if f.department else ''}) — "
                    f"Cabin: {fp.cabin_location if fp else 'Faculty Wing'} | Hours: {fp.office_hours if fp else 'By appointment'}"
                )
        if depts and ("department" in q or "departments" in q or not lines):
            lines.append("**Campus Departments:**")
            for d in depts:
                lines.append(f"• **{d.code} – {d.name}**: {d.description or 'Academic Department'}")
        if lines:
            sections.append("\n".join(lines))

    # 8. Team Builder retrieval
    if wants_team:
        teams = (
            db.query(Team)
            .options(joinedload(Team.requirements), joinedload(Team.members), joinedload(Team.department), joinedload(Team.event))
            .filter(Team.status == "OPEN")
            .order_by(Team.created_at.desc())
            .all()
        )
        if teams:
            user_skills = []
            if user.student_profile:
                user_skills = [ss.skill.name.lower() for ss in user.student_profile.skills if ss.skill]

            lines = [f"**Open Project Teams Looking for Teammates ({len(teams)} available):**"]
            for t in teams[:4]:
                accepted = sum(1 for m in t.members if m.status == "ACCEPTED")
                size = t.requirements.team_size if t.requirements and t.requirements.team_size else 4
                open_spots = max(0, size - accepted)
                req_skills = t.requirements.required_skills if t.requirements else "Various skills"
                matched = [s for s in user_skills if s in req_skills.lower()]
                match_note = f" (Matches your skills: {', '.join(matched)})" if matched else ""
                lines.append(
                    f"• **{t.title}** [{t.category}] — Needs: {req_skills} | {open_spots} open spot(s){match_note}"
                )
            sections.append("\n".join(lines))
        else:
            sections.append("No open project teams are currently recruiting, but you can create a new project team to get AI teammate matches.")
        _add_link(links, "Open AI Team Builder", "/student/team-builder")

    # Fallback if no domain matched or query asks for unavailable data
    if not sections:
        return {
            "content": (
                "I checked the live CampusPilot database, and I could not find verified records matching that specific question. "
                "To avoid providing inaccurate campus details, I only answer using verified campus data.\n\n"
                "Try asking me about:\n"
                "• Published campus notices and deadlines\n"
                "• Upcoming or ongoing events and seat counts\n"
                "• Computer labs, classrooms, and shortest walking routes\n"
                "• Bus routes and departure timings\n"
                "• Open project teams and teammate discovery"
            ),
            "links": [
                {"label": "Browse Notices", "path": "/student/notices"},
                {"label": "Browse Events", "path": "/student/events"},
                {"label": "Campus Map & Navigation", "path": "/student/navigation"},
                {"label": "Bus Timetables", "path": "/student/buses"},
                {"label": "Team Builder", "path": "/student/team-builder"},
            ],
            "suggestions": [
                "Show today's notices.",
                "What events are coming up?",
                "Where is the computer laboratory?",
                "Show bus timings.",
                "Help me find a project teammate.",
            ],
        }

    # Contextual follow-up suggestions
    suggestions = [
        "Show today's notices.",
        "What events are coming up?",
        "Where is the computer laboratory?",
        "Show bus timings.",
        "Help me find a project teammate.",
    ]

    return {
        "content": "\n\n".join(sections),
        "links": links[:6],
        "suggestions": suggestions,
    }
