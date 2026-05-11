"""
StudyFlow — Backend API
A student workload and stress management tool.
Stack: FastAPI + SQLAlchemy + SQLite
"""

from __future__ import annotations

import hashlib
import os
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from sqlalchemy import Date, DateTime, ForeignKey, Integer, String, Text, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, sessionmaker

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

# ---------------------------------------------------------------------------
# Database setup
# ---------------------------------------------------------------------------

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./studyflow.db")

engine_kwargs: dict = {}
if DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_engine(DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(128))
    major: Mapped[str | None] = mapped_column(String(120), nullable=True)
    year: Mapped[str | None] = mapped_column(String(64), nullable=True)
    daily_capacity: Mapped[int] = mapped_column(Integer, default=5)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    tasks: Mapped[list[Task]] = relationship(back_populates="user", cascade="all, delete-orphan")
    sessions: Mapped[list[SessionToken]] = relationship(back_populates="user", cascade="all, delete-orphan")
    checkins: Mapped[list[StressCheckin]] = relationship(back_populates="user", cascade="all, delete-orphan")


class SessionToken(Base):
    __tablename__ = "session_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    token: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    user: Mapped[User] = relationship(back_populates="sessions")


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    course: Mapped[str] = mapped_column(String(120))
    title: Mapped[str] = mapped_column(String(200))
    task_type: Mapped[str] = mapped_column(String(60), default="assignment")
    due_date: Mapped[date] = mapped_column(Date)
    effort: Mapped[int] = mapped_column(Integer, default=3)   # 1–10 scale
    priority: Mapped[int] = mapped_column(Integer, default=3) # 1–5 scale
    status: Mapped[str] = mapped_column(String(30), default="pending")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    user: Mapped[User] = relationship(back_populates="tasks")


class StressCheckin(Base):
    """Records when a student says they're overwhelmed."""
    __tablename__ = "stress_checkins"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    stress_level: Mapped[int] = mapped_column(Integer)   # 1–10
    trigger: Mapped[str | None] = mapped_column(String(120), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    recovery_action: Mapped[str | None] = mapped_column(String(120), nullable=True)
    recovered_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    user: Mapped[User] = relationship(back_populates="checkins")


Base.metadata.create_all(engine)

# ---------------------------------------------------------------------------
# App + CORS
# ---------------------------------------------------------------------------

app = FastAPI(title="StudyFlow API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Auth helpers
# ---------------------------------------------------------------------------

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def get_current_user(
    authorization: str | None = None,
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token_str = authorization.removeprefix("Bearer ").strip()
    row = db.scalar(select(SessionToken).where(SessionToken.token == token_str))
    if not row:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return row.user


DBDep = Annotated[Session, Depends(get_db)]
UserDep = Annotated[User, Depends(get_current_user)]

# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str
    major: str | None = None
    year: str | None = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TaskIn(BaseModel):
    course: str
    title: str
    task_type: str = "assignment"
    due_date: date
    effort: int = 3
    priority: int = 3
    notes: str | None = None


class TaskUpdate(BaseModel):
    course: str | None = None
    title: str | None = None
    task_type: str | None = None
    due_date: date | None = None
    effort: int | None = None
    priority: int | None = None
    status: str | None = None
    notes: str | None = None


class CheckinIn(BaseModel):
    stress_level: int
    trigger: str | None = None
    notes: str | None = None


class ProfileIn(BaseModel):
    name: str | None = None
    major: str | None = None
    year: str | None = None
    daily_capacity: int | None = None


# ---------------------------------------------------------------------------
# Auth routes
# ---------------------------------------------------------------------------

@app.post("/api/auth/register")
def register(payload: RegisterIn, db: DBDep) -> dict:
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")
    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        major=payload.major,
        year=payload.year,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = SessionToken(user_id=user.id, token=str(uuid.uuid4()))
    db.add(token)
    db.commit()
    return {"token": token.token, "user": {"id": user.id, "name": user.name, "email": user.email}}


@app.post("/api/auth/login")
def login(payload: LoginIn, db: DBDep) -> dict:
    user = db.scalar(select(User).where(User.email == payload.email))
    if not user or user.password_hash != hash_password(payload.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = SessionToken(user_id=user.id, token=str(uuid.uuid4()))
    db.add(token)
    db.commit()
    return {"token": token.token, "user": {"id": user.id, "name": user.name, "email": user.email}}


@app.get("/api/auth/me")
def me(user: UserDep) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "major": user.major,
        "year": user.year,
        "daily_capacity": user.daily_capacity,
    }

# ---------------------------------------------------------------------------
# Task routes
# ---------------------------------------------------------------------------

@app.get("/api/tasks")
def list_tasks(user: UserDep, db: DBDep) -> list[dict]:
    tasks = db.scalars(
        select(Task)
        .where(Task.user_id == user.id)
        .order_by(Task.due_date.asc(), Task.priority.asc())
    ).all()
    return [_task_dict(t) for t in tasks]


@app.post("/api/tasks")
def create_task(payload: TaskIn, user: UserDep, db: DBDep) -> dict:
    task = Task(user_id=user.id, **payload.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return _task_dict(task)


@app.put("/api/tasks/{task_id}")
def update_task(task_id: int, payload: TaskUpdate, user: UserDep, db: DBDep) -> dict:
    task = db.get(Task, task_id)
    if not task or task.user_id != user.id:
        raise HTTPException(status_code=404, detail="Task not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(task, key, value)
    db.commit()
    db.refresh(task)
    return _task_dict(task)


@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int, user: UserDep, db: DBDep) -> dict:
    task = db.get(Task, task_id)
    if not task or task.user_id != user.id:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()
    return {"ok": True}


def _task_dict(t: Task) -> dict:
    return {
        "id": t.id,
        "course": t.course,
        "title": t.title,
        "task_type": t.task_type,
        "due_date": t.due_date.isoformat(),
        "effort": t.effort,
        "priority": t.priority,
        "status": t.status,
        "notes": t.notes,
    }

# ---------------------------------------------------------------------------
# Forecast routes
# ---------------------------------------------------------------------------

def _workload_score(tasks: list[Task], target_day: date) -> float:
    """
    Score = sum of (effort * priority_weight) for tasks due soon.
    Tasks due today are weighted heaviest; tasks due in 7 days are lighter.
    """
    score = 0.0
    for t in tasks:
        days_left = (t.due_date - target_day).days
        if 0 <= days_left <= 7:
            urgency = max(0.1, 1 - days_left * 0.12)
            score += t.effort * (t.priority / 3) * urgency
    return round(score, 2)


def _level(score: float) -> str:
    if score >= 15:
        return "high"
    if score >= 7:
        return "medium"
    return "low"


@app.get("/api/forecast")
def forecast(user: UserDep, db: DBDep, days: int = 14) -> dict:
    tasks = db.scalars(
        select(Task).where(Task.user_id == user.id, Task.status != "complete")
    ).all()
    today = date.today()
    result = []
    for i in range(days):
        day = today + timedelta(days=i)
        score = _workload_score(list(tasks), day)
        result.append({"date": day.isoformat(), "score": score, "level": _level(score)})

    total = sum(r["score"] for r in result[:7])
    weekly_level = _level(total / 7)
    tip = {
        "high": "Heavy week ahead — start the hardest task first and split it into steps.",
        "medium": "Moderate load this week. Use short focused blocks to stay on track.",
        "low": "Light week! Great time to get ahead or review older material.",
    }[weekly_level]

    return {
        "days": result,
        "weekly_summary": {"level": weekly_level, "tip": tip},
    }

# ---------------------------------------------------------------------------
# Stress check-in routes
# ---------------------------------------------------------------------------

RECOVERY_TIPS = {
    "too_much_work": "Take a 10-minute break, then write down just the one task that matters most today.",
    "dont_understand": "Watch a 5-minute YouTube summary, then re-read just the intro paragraph.",
    "social_pressure": "Text one friend something encouraging. Social support cuts stress fast.",
    "procrastination": "Set a 2-minute timer and just open the document — starting is the hardest part.",
    "default": "Step away for 5 minutes. Breathe slowly. Then pick the smallest possible next action.",
}

REENTRY_TIPS = [
    "Open your notes for the easiest task and read the first line.",
    "Write down 3 things you already understand about your current assignment.",
    "Set a 15-minute timer and just outline — don't write anything 'finished' yet.",
    "Find one example problem similar to yours and read through the solution.",
]


@app.post("/api/checkin")
def create_checkin(payload: CheckinIn, user: UserDep, db: DBDep) -> dict:
    checkin = StressCheckin(user_id=user.id, **payload.model_dump())
    db.add(checkin)
    db.commit()
    db.refresh(checkin)

    tip = RECOVERY_TIPS.get(payload.trigger or "default", RECOVERY_TIPS["default"])
    if payload.stress_level >= 8:
        tip = "Your stress is high. Before anything else: stand up, drink water, and take 5 slow breaths. " + tip

    return {"id": checkin.id, "recovery_tip": tip}


@app.post("/api/checkin/{checkin_id}/recover")
def mark_recovered(checkin_id: int, user: UserDep, db: DBDep) -> dict:
    checkin = db.get(StressCheckin, checkin_id)
    if not checkin or checkin.user_id != user.id:
        raise HTTPException(status_code=404, detail="Check-in not found")
    checkin.recovered_at = datetime.now(timezone.utc)
    db.commit()

    # Give a re-entry tip based on pending tasks
    pending = db.scalars(
        select(Task)
        .where(Task.user_id == user.id, Task.status != "complete")
        .order_by(Task.priority.asc(), Task.due_date.asc())
        .limit(1)
    ).first()

    if pending:
        reentry = f'Start with "{pending.title}" for {pending.course} — just open it and read the first line.'
    else:
        import random
        reentry = random.choice(REENTRY_TIPS)

    return {"ok": True, "reentry_suggestion": reentry}


@app.get("/api/checkin/history")
def checkin_history(user: UserDep, db: DBDep) -> list[dict]:
    rows = db.scalars(
        select(StressCheckin)
        .where(StressCheckin.user_id == user.id)
        .order_by(StressCheckin.created_at.desc())
        .limit(20)
    ).all()
    return [
        {
            "id": r.id,
            "stress_level": r.stress_level,
            "trigger": r.trigger,
            "notes": r.notes,
            "recovered": r.recovered_at is not None,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]

# ---------------------------------------------------------------------------
# Profile
# ---------------------------------------------------------------------------

@app.get("/api/profile")
def get_profile(user: UserDep) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "major": user.major,
        "year": user.year,
        "daily_capacity": user.daily_capacity,
    }


@app.put("/api/profile")
def update_profile(payload: ProfileIn, user: UserDep, db: DBDep) -> dict:
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(user, key, value)
    db.commit()
    db.refresh(user)
    return {"ok": True}

# ---------------------------------------------------------------------------
# Resources
# ---------------------------------------------------------------------------

RESOURCES = [
    {"id": 1, "category": "Mental Health", "title": "Campus Counseling Center", "description": "Free confidential counseling sessions for enrolled students.", "link": "https://counseling.university.edu"},
    {"id": 2, "category": "Mental Health", "title": "Crisis Text Line", "description": "Text HOME to 741741 to connect with a crisis counselor 24/7.", "link": "https://crisistextline.org"},
    {"id": 3, "category": "Academic Help", "title": "Tutoring Center", "description": "Drop-in and scheduled tutoring for most core subjects.", "link": "https://tutoring.university.edu"},
    {"id": 4, "category": "Academic Help", "title": "Writing Center", "description": "Help with essays, research papers, and citations at any stage.", "link": "https://writing.university.edu"},
    {"id": 5, "category": "Study Skills", "title": "Pomodoro Timer", "description": "Work in focused 25-minute blocks with short breaks in between.", "link": "https://pomofocus.io"},
    {"id": 6, "category": "Study Skills", "title": "Notion (free for students)", "description": "Organize notes, tasks, and projects in one place.", "link": "https://notion.so/students"},
]


@app.get("/api/resources")
def resources() -> list[dict]:
    return RESOURCES
