# CampusPilot AI – Your Smart Campus Companion

CampusPilot AI is an integrated smart-campus platform uniting authentication, role-based dashboards, realtime notifications (WebSockets), AI-driven Lost & Found matching, AI circular summarization, timetable-based classroom availability, shortest-path campus navigation, AI team building, bus transit timetables, study spot recommendations, smart maintenance, and 24/7 emergency SOS assistance.

---

## 🛠️ Technology Stack

* **Frontend:** React 19, Vite, Tailwind CSS, React Router, Lucide React, Axios, Recharts, Leaflet & OpenStreetMap.
* **Backend:** Python 3.10+, FastAPI, Pydantic v2, SQLAlchemy 2.0 ORM, JWT Authentication (`python-jose` + `bcrypt`), WebSockets.
* **Database:** SQLite (local development zero-friction setup) and PostgreSQL / Supabase (production target with SQL schema & migrations in `/database`).
* **AI & Realtime Capabilities:**
  * Multi-factor Lost & Found matching and smart maintenance triage.
  * Structured notice summarization (Title, Dates, Venues, Deadlines, Required Actions).
  * Dijkstra shortest path campus navigation.
  * Realtime in-app WebSocket notifications with targeted delivery (`USER`, `COURSE`, `DEPARTMENT`, `ROLE`, `ALL`) and pluggable email/push channel adapters.

---

## 🚀 Quick Start Guide

### 1. Environment Variables (`backend/.env`)

Copy `backend/.env.example` to `backend/.env`:

```bash
cd backend
cp .env.example .env
```

Key environment variables:

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PROJECT_NAME` | Application display name | `CampusPilot AI` |
| `ENV` | Runtime environment (`development` / `production`) | `development` |
| `SECRET_KEY` | JWT signing secret (replace in production) | — |
| `ALGORITHM` | JWT algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime in minutes | `10080` (7 days) |
| `DATABASE_URL` | SQLite or PostgreSQL/Supabase connection string | `sqlite:///./campus_pilot.db` |
| `SUPABASE_URL` | Optional Supabase project URL | `""` |
| `SUPABASE_ANON_KEY` | Optional Supabase anon key | `""` |
| `CORS_ORIGINS` | Allowed frontend origins JSON list | `["http://localhost:5173", ...]` |
| `EMAIL_NOTIFICATIONS_ENABLED` | Enable future SMTP email channel adapter | `false` |
| `PUSH_NOTIFICATIONS_ENABLED` | Enable future Web Push/FCM channel adapter | `false` |

### 2. Database Setup (Local SQLite or Supabase PostgreSQL)

#### Option A: Local SQLite (Zero-config)
1. Keep `DATABASE_URL="sqlite:///./campus_pilot.db"` in `backend/.env`.
2. Seed all campus tables (users, departments, courses, events, notices, notifications, rooms, buses, etc.):
   ```bash
   cd backend
   python -m app.database.seed
   ```

#### Option B: Supabase (PostgreSQL)
1. Create a new project in [Supabase](https://supabase.com/).
2. Open the **SQL Editor** in Supabase and run:
   - `database/schema.sql` (or run `database/migrations/001_initial_schema.sql` followed by `database/migrations/002_courses_events_notifications.sql`)
   - Optionally run `database/seed.sql` for baseline departments, courses, and events.
3. Copy your Supabase PostgreSQL connection URI into `backend/.env`:
   ```env
   DATABASE_URL="postgresql://postgres:<YOUR-PASSWORD>@db.<PROJECT-REF>.supabase.co:5432/postgres"
   ```
4. Run `python -m app.database.seed` from `backend/` to create all ORM tables and seed demo accounts, courses, events, and notifications.

### 3. Backend Setup & Run

```bash
cd backend

# Create & activate virtual environment
python -m venv .venv
.\.venv\Scripts\activate      # Windows PowerShell/CMD
# source .venv/bin/activate   # macOS / Linux

# Install dependencies
pip install -r requirements.txt

# Seed database
python -m app.database.seed

# Start FastAPI server (REST + WebSockets)
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Swagger UI & OpenAPI docs: `http://127.0.0.1:8000/docs`

### 4. Frontend Setup & Run

```bash
cd frontend
npm install
npm run dev
```
Application URL: `http://localhost:5173/` (Vite proxies `/api` HTTP and WebSocket `/api/notifications/ws` traffic to `http://127.0.0.1:8000`).

---

## 🧪 Testing

### Automated Backend Tests (`pytest`)
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
Covers `/api/health`, centralized validation & HTTP error middleware, authentication, `/api/dashboard/summary`, `/api/courses`, `/api/events`, targeted notification creation (`USER`, `COURSE`, `DEPARTMENT`, `ALL`), read/delete operations, and live WebSocket delivery (`/api/notifications/ws`).

### Manual API Verification
```bash
# 1. Health check
curl http://127.0.0.1:8000/api/health

# 2. Login as Student (get JWT token)
curl -X POST http://127.0.0.1:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"rahul@campus.edu\",\"password\":\"Student@123\"}"

# 3. Fetch dashboard summary (replace <TOKEN>)
curl http://127.0.0.1:8000/api/dashboard/summary \
  -H "Authorization: Bearer <TOKEN>"

# 4. List notifications & unread count
curl http://127.0.0.1:8000/api/notifications \
  -H "Authorization: Bearer <TOKEN>"
curl http://127.0.0.1:8000/api/notifications/unread-count \
  -H "Authorization: Bearer <TOKEN>"
```

---

## 📡 Core API Endpoints

| Group | Method & Path | Description |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Service & database connectivity check |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | JWT auth & user profile |
| **Dashboard** | `GET /api/dashboard/summary` | Role-aware stats, courses, upcoming events, announcements, notifications, buses |
| **Courses** | `GET /api/courses`, `POST /api/courses`, `POST /api/courses/{id}/enroll` | Course catalog & enrollment |
| **Events** | `GET /api/events`, `POST /api/events` | Upcoming campus events & deadlines |
| **Notifications** | `GET /api/notifications`, `GET /api/notifications/unread-count`, `GET /api/notifications/targets` | List, unread count, audience targets |
| **Notifications** | `POST /api/notifications` | Dispatch targeted notifications (`USER`, `COURSE`, `DEPARTMENT`, `ROLE`, `ALL`) |
| **Notifications** | `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all` | Mark single or all as read |
| **Notifications** | `DELETE /api/notifications/{id}`, `DELETE /api/notifications` | Delete single or clear read notifications |
| **Realtime** | `WS /api/notifications/ws?token=<JWT>` | Realtime WebSocket notification stream |
| **Campus Modules** | `/api/notices`, `/api/rooms`, `/api/lost-found`, `/api/navigation`, `/api/teams`, `/api/buses`, `/api/study-spots`, `/api/emergency`, `/api/maintenance`, `/api/admin` | Smart campus feature routers |

---

## 👥 Default Demo Credentials

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **Student** | `rahul@campus.edu` | `Student@123` | CS 6th Semester, Skills: Python, React, ML |
| **Faculty** | `sharma@campus.edu` | `Faculty@123` | Dr. Ramesh Sharma (Professor & HOD, CS) |
| **Admin** | `admin@campus.edu` | `Admin@123` | Campus Central Administrator |

---

## 📂 Project Structure

```
campusAI/
├── database/
│   ├── schema.sql                # Full PostgreSQL / Supabase DDL
│   ├── seed.sql                  # Baseline SQL seed data
│   └── migrations/               # Numbered SQL migration scripts
├── backend/
│   ├── app/
│   │   ├── auth/                 # JWT creation, bcrypt hashing, role dependency checks
│   │   ├── config.py             # Pydantic BaseSettings (.env)
│   │   ├── controllers/          # Request/permission orchestration layer
│   │   ├── database/             # SQLAlchemy engine, init_db, seed.py
│   │   ├── middleware/           # Request logging & centralized error handlers
│   │   ├── models/               # SQLAlchemy ORM models (User, Course, Event, Notification, etc.)
│   │   ├── routes/               # FastAPI REST & WebSocket routers
│   │   ├── schemas/              # Pydantic v2 validation schemas
│   │   └── services/             # Notification dispatcher, WebSocket manager, dashboard & AI services
│   ├── tests/                    # Automated pytest suite
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/           # Navbar (bell + panel), SendNotificationModal, Sidebar, ErrorState, etc.
│   │   ├── contexts/             # AuthContext, NotificationContext (WebSocket), ThemeContext
│   │   ├── layouts/              # DashboardLayout
│   │   ├── pages/                # Student, Faculty, Admin & Auth pages
│   │   ├── services/             # api.js, campusService.js
│   │   └── App.jsx
│   └── vite.config.js
└── README.md
```
