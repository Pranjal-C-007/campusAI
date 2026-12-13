from contextlib import asynccontextmanager
import logging
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.config import settings
from app.database.connection import SessionLocal, init_db
import app.models  # Register all models for SQLAlchemy
from app.middleware import RequestLoggingMiddleware, register_exception_handlers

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
from app.routes.dashboard import courses_router, dashboard_router, events_router

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("campuspilot.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        init_db()
    except Exception as exc:
        logger.warning("Database initialization skipped/deferred during startup: %s", exc)
    yield


app = FastAPI(
    title="CampusPilot AI API",
    description="Unified Backend API for CampusPilot AI – Your Smart Campus Companion",
    version="1.1.0",
    lifespan=lifespan,
)

# Middleware & Global Exception Handlers
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
register_exception_handlers(app)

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
app.include_router(dashboard_router, prefix="/api")
app.include_router(courses_router, prefix="/api")
app.include_router(events_router, prefix="/api")


@app.get("/")
def root():
    return {
        "project": "CampusPilot AI",
        "tagline": "Your Smart Campus Companion",
        "version": "1.1.0",
        "status": "operational",
        "docs_url": "/docs",
    }


@app.get("/api/health")
def health_check():
    db_status = "connected"
    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        logger.warning("Health check database probe failed: %s", exc)
        db_status = "unavailable"
    finally:
        db.close()

    return {
        "status": "healthy",
        "service": "CampusPilot AI Backend",
        "database": db_status,
        "environment": settings.ENV,
    }
