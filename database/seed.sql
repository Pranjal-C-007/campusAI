-- Seed SQL for PostgreSQL / Supabase (mirrors backend/app/database/seed.py)
-- Note: For full demo data with hashed passwords and AI summaries, run `python -m app.database.seed`.

INSERT INTO departments (code, name, description) VALUES
    ('CSE', 'Computer Science & Engineering', 'Department of Computer Science & Engineering'),
    ('IT', 'Information Technology', 'Department of Information Technology'),
    ('ECE', 'Electronics & Communication', 'Department of Electronics & Communication'),
    ('MECH', 'Mechanical Engineering', 'Department of Mechanical Engineering'),
    ('MGMT', 'Management Studies', 'Department of Management Studies')
ON CONFLICT (code) DO NOTHING;

INSERT INTO courses (code, title, description, department_id, semester, credits, schedule_info, room_code)
SELECT 'CS601', 'Artificial Intelligence & Machine Learning', 'Core ML algorithms, neural networks, and campus AI applications.', d.id, 6, 4, 'Mon/Wed/Fri 10:00 AM - 11:00 AM', 'A-204'
FROM departments d WHERE d.code = 'CSE'
ON CONFLICT (code) DO NOTHING;

INSERT INTO courses (code, title, description, department_id, semester, credits, schedule_info, room_code)
SELECT 'CS602', 'Distributed Systems & Cloud Computing', 'Microservices, consensus, and scalable cloud architectures.', d.id, 6, 4, 'Tue/Thu 11:30 AM - 1:00 PM', 'A-301'
FROM departments d WHERE d.code = 'CSE'
ON CONFLICT (code) DO NOTHING;

INSERT INTO courses (code, title, description, department_id, semester, credits, schedule_info, room_code)
SELECT 'IT601', 'Full-Stack Web Engineering', 'Modern React, FastAPI, PostgreSQL, and realtime WebSockets.', d.id, 6, 3, 'Mon/Thu 2:00 PM - 3:30 PM', 'B-105'
FROM departments d WHERE d.code = 'IT'
ON CONFLICT (code) DO NOTHING;

INSERT INTO events (title, description, event_type, event_date, registration_deadline, venue, target_audience)
VALUES
    ('Workshop on Web Development & Realtime APIs', 'Hands-on session building FastAPI WebSocket apps and React dashboards.', 'WORKSHOP', CURRENT_TIMESTAMP + INTERVAL '3 days', CURRENT_TIMESTAMP + INTERVAL '2 days', 'Seminar Hall A', 'ALL'),
    ('CampusPilot Hackathon - TechFest 2026', '24-hour inter-department innovation challenge in AI, IoT, and Campus Tech.', 'HACKATHON', CURRENT_TIMESTAMP + INTERVAL '7 days', CURRENT_TIMESTAMP + INTERVAL '5 days', 'Grand University Auditorium', 'ALL'),
    ('CS601 AI Lab Project Submission Deadline', 'Submit final model evaluation report and code repository.', 'DEADLINE', CURRENT_TIMESTAMP + INTERVAL '4 days', CURRENT_TIMESTAMP + INTERVAL '4 days', 'Online LMS / Room A-204', 'CSE'),
    ('Campus Placement Drive - TechCorp', 'Pre-placement talk and aptitude screening for final-year students.', 'PLACEMENT', CURRENT_TIMESTAMP + INTERVAL '11 days', CURRENT_TIMESTAMP + INTERVAL '9 days', 'Main Auditorium', 'STUDENT');
