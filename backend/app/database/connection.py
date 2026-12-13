from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_notification_columns() -> None:
    """Safely add new notification targeting/channel columns if an older DB file exists."""
    inspector = inspect(engine)
    if "notifications" not in inspector.get_table_names():
        return

    existing_cols = {col["name"] for col in inspector.get_columns("notifications")}
    alterations = {
        "sender_id": "INTEGER",
        "priority": "VARCHAR(20) DEFAULT 'NORMAL'",
        "target_type": "VARCHAR(30) DEFAULT 'USER'",
        "target_id": "INTEGER",
        "target_label": "VARCHAR(100)",
        "channel": "VARCHAR(30) DEFAULT 'IN_APP'",
        "delivery_status": "VARCHAR(30) DEFAULT 'DELIVERED'",
        "batch_id": "VARCHAR(64)",
        "read_at": "TIMESTAMP",
    }

    with engine.begin() as conn:
        for col_name, col_def in alterations.items():
            if col_name not in existing_cols:
                conn.execute(text(f"ALTER TABLE notifications ADD COLUMN {col_name} {col_def}"))


def init_db() -> None:
    """Create all ORM tables and apply lightweight column upgrades."""
    import app.models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    ensure_notification_columns()
