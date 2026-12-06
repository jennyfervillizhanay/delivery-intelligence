"""Make alert acknowledgements personal while preserving every existing acknowledgement."""

from alembic import op

revision = "003"
down_revision = "002"


def upgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.drop_constraint("alert_acknowledgements_pkey", "alert_acknowledgements", type_="primary")
        op.create_primary_key(
            "alert_acknowledgements_pkey", "alert_acknowledgements", ["key", "user_id"]
        )
    else:
        with op.batch_alter_table(
            "alert_acknowledgements",
            recreate="always",
            naming_convention={"pk": "pk_%(table_name)s"},
        ) as batch:
            batch.drop_constraint("pk_alert_acknowledgements", type_="primary")
            batch.create_primary_key("pk_alert_acknowledgements", ["key", "user_id"])


def downgrade():
    raise RuntimeError(
        "No se puede perder reconocimientos personales. Restaura una copia si necesitas volver a la versión anterior."
    )
