# CampusPilot AI – Your Smart Campus Companion

CampusPilot AI is an integrated smart-campus platform uniting authentication, AI-driven Lost & Found matching, AI circular summarization, timetable-based classroom availability, shortest-path campus navigation, AI team building, bus transit timetables, study spot recommendations, and 24/7 emergency SOS assistance.

---

## 🛠️ Technology Stack

* **Frontend:** React 19, Vite, Tailwind CSS, React Router, Lucide React, Axios, Recharts, Leaflet & OpenStreetMap.
* **Backend:** Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0 ORM, JWT Authentication with Bcrypt password hashing.
* **Database:** SQLite (local development zero-friction setup) and PostgreSQL (production target on Render/Railway/Supabase).
* **AI Algorithms:**
  * Multi-factor Lost & Found scoring (Category 15%, Text similarity 40%, Location 25%, Proximity 10%, Color 10%).
  * Structured notice information extraction (Title, Dates, Venues, Deadlines, Required Actions).
  * Dijkstra shortest path graph navigation over campus nodes and edges with turn-by-turn guidance.
  * Student project compatibility matching engine.

---

## 🚀 Quick Start Guide

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Activate virtual environment
..\.venv\Scripts\activate   # Windows
# or: source ../.venv/bin/activate # Unix

# (Optional) Seed database with realistic campus data
python -m app.database.seed

# Start the FastAPI server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
API Documentation and Swagger UI are available at: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup

```bash
# In a new terminal, navigate to frontend
cd frontend

# Install dependencies (already installed in workspace)
npm install

# Start Vite dev server
npm run dev
```
Access the application at: `http://localhost:5173/`

---

## 👥 Default Demo Credentials

CampusPilot includes three pre-seeded user roles for instant testing:

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **Student** | `rahul@campus.edu` | `Student@123` | CS 6th Semester, Skills: Python, React, ML |
| **Faculty** | `sharma@campus.edu` | `Faculty@123` | Dr. Ramesh Sharma (Professor & HOD, CS) |
| **Admin** | `admin@campus.edu` | `Admin@123` | Campus Central Administrator |

*Tip: The login page at `http://localhost:5173/login` includes one-click demo login buttons for each role.*

---

## 📂 Project Structure

```
campus ai/
├── backend/
│   ├── app/
│   │   ├── auth/           # JWT creation, bcrypt hashing, role dependency checks
│   │   ├── database/       # SQLAlchemy engine, base, connection, seed.py
│   │   ├── models/         # 22+ database tables (User, Room, LostItem, Notice, Bus, etc.)
│   │   ├── routes/         # REST API routers (/api/auth, /api/rooms, /api/notices, etc.)
│   │   ├── schemas/        # Pydantic request/response validation schemas
│   │   ├── services/       # AI matching, notice parser, Dijkstra pathfinding, team matching
│   │   ├── config.py       # Pydantic BaseSettings
│   │   └── main.py         # App initialization, CORS, router mounting
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, Sidebar, StatusBadge, DashboardCard, Modal, SearchBar
│   │   ├── contexts/       # AuthContext, NotificationContext
│   │   ├── layouts/        # DashboardLayout
│   │   ├── pages/
│   │   │   ├── auth/       # LoginPage, RegisterPage
│   │   │   ├── student/    # Dashboard, LostFound, Notices, Rooms, Navigation, TeamBuilder, Buses, StudySpots, SOS, Profile
│   │   │   ├── faculty/    # Dashboard, CreateNotice
│   │   │   └── admin/      # Dashboard, Users
│   │   ├── routes/         # ProtectedRoute
│   │   ├── services/       # api.js, campusService.js
│   │   ├── App.jsx         # Complete client-side routing tree
│   │   ├── main.jsx        # Root provider mounting
│   │   └── index.css       # Tailwind directives & glassmorphism utilities
│   ├── tailwind.config.js
│   └── vite.config.js
│
└── README.md
```
