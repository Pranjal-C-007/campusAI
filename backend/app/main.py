from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.config import settings
from app.database.connection import engine, Base
import app.models  # Register all models for SQLAlchemy

# Import all routers
from app.routes.auth import router as auth_router
from app.routes.users import router as users_router
from app.routes.lost_found import router as lost_found_router
from app.routes.notices import router as notices_router
from app.routes.rooms import router as rooms_router
from app.routes.navigation import router as navigation_router
from app.routes.teams import router as teams_router
from app.routes.buses import router as buses_router
from app.routes.study_spots import router as study_spots_router
from app.routes.emergency import router as emergency_router
from app.routes.notifications import router as notifications_router
from app.routes.search import router as search_router
from app.routes.admin import router as admin_router
from app.routes.maintenance import router as maintenance_router
from app.routes.events import router as events_router
from app.routes.assistant import router as assistant_router
from app.routes.summaries import router as summaries_router
from app.database.connection import SessionLocal
from app.database.maintenance_seed import seed_maintenance_data
from app.database.migrations import (
    run_schema_migrations,
    backfill_notice_defaults,
    seed_events_defaults,
    seed_team_defaults,
)

# Create all database tables and apply safe column migrations
Base.metadata.create_all(bind=engine)
run_schema_migrations(engine)


def _init_app_data():
    db = SessionLocal()
    try:
        seed_maintenance_data(db)
        backfill_notice_defaults(db)
        seed_events_defaults(db)
        seed_team_defaults(db)
    finally:
        db.close()


_init_app_data()

app = FastAPI(
    title="CampusPilot AI API",
    description="Unified Backend API for CampusPilot AI – Your Smart Campus Companion",
    version="1.0.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static Uploads directory
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include API Routers under /api
app.include_router(auth_router, prefix="/api")
app.include_router(users_router, prefix="/api")
app.include_router(lost_found_router, prefix="/api")
app.include_router(notices_router, prefix="/api")
app.include_router(rooms_router, prefix="/api")
app.include_router(navigation_router, prefix="/api")
app.include_router(teams_router, prefix="/api")
app.include_router(buses_router, prefix="/api")
app.include_router(study_spots_router, prefix="/api")
app.include_router(emergency_router, prefix="/api")
app.include_router(notifications_router, prefix="/api")
app.include_router(search_router, prefix="/api")
app.include_router(admin_router, prefix="/api")
app.include_router(maintenance_router, prefix="/api")
app.include_router(events_router, prefix="/api")
app.include_router(assistant_router, prefix="/api")
app.include_router(summaries_router, prefix="/api")


@app.get("/")
def root():
    return {
        "project": "CampusPilot AI",
        "tagline": "Your Smart Campus Companion",
        "version": "1.0.0",
        "status": "operational",
        "docs_url": "/docs"
    }


@app.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "CampusPilot AI Backend"}
