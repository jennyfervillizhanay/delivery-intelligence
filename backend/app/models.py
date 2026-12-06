from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import String, ForeignKey, Numeric, UniqueConstraint, JSON
from sqlalchemy.orm import Mapped, mapped_column
from .db import Base


def now():
    return datetime.now(timezone.utc).isoformat()


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    first_name: Mapped[str] = mapped_column(String(80), default="")
    last_name: Mapped[str] = mapped_column(String(100), default="")
    password_hash: Mapped[str]
    role: Mapped[str] = mapped_column(default="Administrador")
    department: Mapped[str] = mapped_column(default="PMO")
    title: Mapped[str] = mapped_column(default="Responsable de inteligencia de negocio")
    preferences: Mapped[dict] = mapped_column(JSON, default=dict)
    photo: Mapped[str | None]


class Session(Base):
    __tablename__ = "sessions"
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires: Mapped[float]
    csrf: Mapped[str]


class Project(Base):
    __tablename__ = "projects"
    id: Mapped[str] = mapped_column(String(30), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), unique=True)
    department: Mapped[str] = mapped_column(String(60))
    program: Mapped[str] = mapped_column(String(80))
    owner: Mapped[str] = mapped_column(String(100))
    status: Mapped[str] = mapped_column(String(40))
    currency: Mapped[str] = mapped_column(String(3), default="EUR")


class Snapshot(Base):
    __tablename__ = "snapshots"
    __table_args__ = (UniqueConstraint("project_id", "date", name="uq_snapshot_project_date"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id"), index=True)
    date: Mapped[str] = mapped_column(String(10), index=True)
    bac: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    pv: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    ev: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    ac: Mapped[Decimal] = mapped_column(Numeric(16, 2))
    source: Mapped[str] = mapped_column(String(120), default="Semilla sintética 42")
    imported_at: Mapped[str] = mapped_column(default=now)
    calculation_version: Mapped[str] = mapped_column(default="evm-1")


class Activity(Base):
    __tablename__ = "activities"
    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id"), index=True)
    name: Mapped[str]
    created: Mapped[str] = mapped_column(String(10))
    started: Mapped[str | None] = mapped_column(String(10))
    due: Mapped[str] = mapped_column(String(10))
    completed: Mapped[str | None] = mapped_column(String(10))
    milestone: Mapped[bool] = mapped_column(default=False)


class ImportBatch(Base):
    __tablename__ = "imports"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    filename: Mapped[str]
    created: Mapped[str] = mapped_column(default=now)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    status: Mapped[str] = mapped_column(default="Validado")
    rows: Mapped[list] = mapped_column(JSON)
    issues: Mapped[list] = mapped_column(JSON)
    inserted: Mapped[int] = mapped_column(default=0)


class Audit(Base):
    __tablename__ = "audit_events"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str]
    detail: Mapped[str]
    created: Mapped[str] = mapped_column(default=now)


class Acknowledgement(Base):
    __tablename__ = "alert_acknowledgements"
    key: Mapped[str] = mapped_column(String(180), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    created: Mapped[str] = mapped_column(default=now)


class ExternalIssue(Base):
    __tablename__ = "external_issues"
    id: Mapped[int] = mapped_column(primary_key=True)
    repository: Mapped[str]
    number: Mapped[int]
    title: Mapped[str]
    state: Mapped[str]
    url: Mapped[str]
    synced_at: Mapped[str] = mapped_column(default=now)


class SourceConfig(Base):
    __tablename__ = "source_configs"
    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    name: Mapped[str] = mapped_column(String(160))
    kind: Mapped[str] = mapped_column(String(30))
    created: Mapped[str] = mapped_column(default=now)
    freshness_days: Mapped[int] = mapped_column(default=7)
    last_success: Mapped[str | None]


class ReportRun(Base):
    __tablename__ = "report_runs"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    created: Mapped[str] = mapped_column(default=now)
    report_type: Mapped[str] = mapped_column(String(30))
    format: Mapped[str] = mapped_column(String(8))
    filters: Mapped[dict] = mapped_column(JSON)
    project_count: Mapped[int]
    byte_count: Mapped[int]
