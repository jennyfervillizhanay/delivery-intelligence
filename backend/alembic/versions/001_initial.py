"""Initial relational schema; versioned metadata frozen to migration 001."""

from alembic import op
import sqlalchemy as sa

revision = "001"
down_revision = None


def upgrade():
    op.create_table(
        "users",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("email", sa.String(254), unique=True, nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("password_hash", sa.String, nullable=False),
        sa.Column("role", sa.String, nullable=False),
        sa.Column("department", sa.String, nullable=False),
        sa.Column("title", sa.String, nullable=False),
        sa.Column("preferences", sa.JSON, nullable=False),
        sa.Column("photo", sa.String),
    )
    op.create_table(
        "sessions",
        sa.Column("token_hash", sa.String(64), primary_key=True),
        sa.Column(
            "user_id", sa.Integer, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("expires", sa.Float, nullable=False),
        sa.Column("csrf", sa.String, nullable=False),
    )
    op.create_index("ix_sessions_user_id", "sessions", ["user_id"])
    op.create_table(
        "projects",
        sa.Column("id", sa.String(30), primary_key=True),
        sa.Column("name", sa.String(160), unique=True, nullable=False),
        sa.Column("department", sa.String(60), nullable=False),
        sa.Column("program", sa.String(80), nullable=False),
        sa.Column("owner", sa.String(100), nullable=False),
        sa.Column("status", sa.String(40), nullable=False),
        sa.Column("currency", sa.String(3), nullable=False),
    )
    op.create_table(
        "snapshots",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("project_id", sa.String(30), sa.ForeignKey("projects.id"), nullable=False),
        sa.Column("date", sa.String(10), nullable=False),
        *[sa.Column(n, sa.Numeric(16, 2), nullable=False) for n in ("bac", "pv", "ev", "ac")],
        sa.Column("source", sa.String(120), nullable=False),
        sa.Column("imported_at", sa.String, nullable=False),
        sa.Column("calculation_version", sa.String, nullable=False),
        sa.UniqueConstraint("project_id", "date", name="uq_snapshot_project_date"),
    )
    op.create_index("ix_snapshots_project_id", "snapshots", ["project_id"])
    op.create_index("ix_snapshots_date", "snapshots", ["date"])
    op.create_table(
        "activities",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("project_id", sa.String(30), sa.ForeignKey("projects.id"), nullable=False),
        sa.Column("name", sa.String, nullable=False),
        sa.Column("created", sa.String(10), nullable=False),
        sa.Column("started", sa.String(10)),
        sa.Column("due", sa.String(10), nullable=False),
        sa.Column("completed", sa.String(10)),
        sa.Column("milestone", sa.Boolean, nullable=False),
    )
    op.create_index("ix_activities_project_id", "activities", ["project_id"])
    op.create_table(
        "imports",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("filename", sa.String, nullable=False),
        sa.Column("created", sa.String, nullable=False),
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("status", sa.String, nullable=False),
        sa.Column("rows", sa.JSON, nullable=False),
        sa.Column("issues", sa.JSON, nullable=False),
        sa.Column("inserted", sa.Integer, nullable=False),
    )
    op.create_table(
        "audit_events",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id")),
        sa.Column("action", sa.String, nullable=False),
        sa.Column("detail", sa.String, nullable=False),
        sa.Column("created", sa.String, nullable=False),
    )
    op.create_table(
        "alert_acknowledgements",
        sa.Column("key", sa.String(180), primary_key=True),
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created", sa.String, nullable=False),
    )
    op.create_table(
        "external_issues",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("repository", sa.String, nullable=False),
        sa.Column("number", sa.Integer, nullable=False),
        sa.Column("title", sa.String, nullable=False),
        sa.Column("state", sa.String, nullable=False),
        sa.Column("url", sa.String, nullable=False),
        sa.Column("synced_at", sa.String, nullable=False),
    )


def downgrade():
    for table in (
        "external_issues",
        "alert_acknowledgements",
        "audit_events",
        "imports",
        "activities",
        "snapshots",
        "projects",
        "sessions",
        "users",
    ):
        op.drop_table(table)
