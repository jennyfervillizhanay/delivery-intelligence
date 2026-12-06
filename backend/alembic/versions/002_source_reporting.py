"""Add source preferences, report history and personal name fields without replacing data."""

from alembic import op
import sqlalchemy as sa

revision = "002"
down_revision = "001"


def upgrade():
    op.add_column(
        "users", sa.Column("first_name", sa.String(80), nullable=False, server_default="")
    )
    op.add_column(
        "users", sa.Column("last_name", sa.String(100), nullable=False, server_default="")
    )
    op.create_table(
        "source_configs",
        sa.Column("id", sa.String(80), primary_key=True),
        sa.Column("name", sa.String(160), nullable=False),
        sa.Column("kind", sa.String(30), nullable=False),
        sa.Column("created", sa.String, nullable=False),
        sa.Column("freshness_days", sa.Integer, nullable=False),
        sa.Column("last_success", sa.String),
    )
    op.create_table(
        "report_runs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.Integer, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created", sa.String, nullable=False),
        sa.Column("report_type", sa.String(30), nullable=False),
        sa.Column("format", sa.String(8), nullable=False),
        sa.Column("filters", sa.JSON, nullable=False),
        sa.Column("project_count", sa.Integer, nullable=False),
        sa.Column("byte_count", sa.Integer, nullable=False),
    )
    op.create_index("ix_report_runs_user_id", "report_runs", ["user_id"])
    op.execute(
        "UPDATE users SET name='Alex Rivera',first_name='Alex',last_name='Rivera' WHERE email='admin@delivery.local' AND name='Administración' AND first_name='' AND last_name=''"
    )


def downgrade():
    op.drop_table("report_runs")
    op.drop_table("source_configs")
    op.drop_column("users", "last_name")
    op.drop_column("users", "first_name")
