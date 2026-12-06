import os
from datetime import datetime, timezone
from sqlalchemy import select, func
from .models import SourceConfig, Snapshot, ImportBatch, ExternalIssue, Audit
from .analytics_helpers import source_key


def ensure_sources(db):
    if not db.get(SourceConfig, "demo:42"):
        db.add(
            SourceConfig(
                id="demo:42", name="Escenario Editorial 2026", kind="Sintética", freshness_days=0
            )
        )
    if not db.get(SourceConfig, "github:issues"):
        db.add(
            SourceConfig(id="github:issues", name="GitHub Issues", kind="GitHub", freshness_days=7)
        )
    for batch in db.scalars(select(ImportBatch)).all():
        sid = "import:" + batch.id
        if not db.get(SourceConfig, sid):
            db.add(
                SourceConfig(
                    id=sid,
                    name=batch.filename,
                    kind="Archivo",
                    created=batch.created,
                    freshness_days=30,
                )
            )
    db.flush()


def list_sources(db):
    ensure_sources(db)
    snapshots = db.scalars(select(Snapshot)).all()
    batches = {b.id: b for b in db.scalars(select(ImportBatch)).all()}
    rows = []
    current = datetime.now(timezone.utc)
    for config in db.scalars(select(SourceConfig).order_by(SourceConfig.created)).all():
        records = [s for s in snapshots if source_key(s.source) == config.id]
        batch = (
            batches.get(config.id.removeprefix("import:"))
            if config.id.startswith("import:")
            else None
        )
        last = max((s.imported_at for s in records), default=None)
        state = (
            "Disponible" if records else "Sin registros confirmados" if batch else "Sin configurar"
        )
        count = len(records)
        errors = len(batch.issues) if batch else 0
        if config.kind == "GitHub":
            repo = os.environ.get("GITHUB_REPOSITORY", "")
            configured = bool(os.environ.get("GITHUB_TOKEN") and repo)
            success = (
                db.scalar(
                    select(Audit)
                    .where(Audit.action == "github.sync", Audit.detail == repo)
                    .order_by(Audit.id.desc())
                    .limit(1)
                )
                if repo
                else None
            )
            last = success.created if success else None
            count = (
                db.scalar(
                    select(func.count(ExternalIssue.id)).where(ExternalIssue.repository == repo)
                )
                if repo
                else 0
            )
            state = (
                "Sincronizada"
                if configured and last
                else "Sin verificar"
                if configured
                else "Sin configurar"
            )
        age = (
            (current - datetime.fromisoformat(last).replace(tzinfo=timezone.utc)).total_seconds()
            / 86400
            if last
            else None
        )
        freshness = (
            "Escenario simulado"
            if config.kind == "Sintética"
            else "Sin datos"
            if age is None
            else "Desactualizada"
            if age > config.freshness_days
            else "Actualizada"
        )
        rows.append(
            dict(
                id=config.id,
                name=config.name,
                kind=config.kind,
                created=config.created,
                last_update=last,
                reference=max((s.date for s in records), default=None),
                records=count,
                errors=errors,
                status=state,
                freshness=freshness,
                freshness_days=config.freshness_days,
                origin="Semilla 42"
                if config.kind == "Sintética"
                else batch.filename
                if batch
                else os.environ.get("GITHUB_REPOSITORY", ""),
                synthetic=config.kind == "Sintética",
            )
        )
    db.commit()
    return rows


def source_detail(db, source_id):
    source = next((s for s in list_sources(db) if s["id"] == source_id), None)
    if not source:
        return None
    batch = (
        db.get(ImportBatch, source_id.removeprefix("import:"))
        if source_id.startswith("import:")
        else None
    )
    from sqlalchemy import or_

    details = [source_id]
    if batch:
        details.append(batch.id)
    if source_id == "github:issues" and source["origin"]:
        details.append(source["origin"])
    events = db.scalars(
        select(Audit)
        .where(or_(*(Audit.detail == value for value in details)))
        .order_by(Audit.id.desc())
        .limit(30)
    ).all()
    return dict(
        **source,
        issues=batch.issues if batch else [],
        history=[dict(action=e.action, date=e.created) for e in events],
        technical={
            "calculation_version": "evm-1",
            "provenance": "Datos sintéticos reproducibles. Línea base financiera lineal."
            if source["synthetic"]
            else "Archivo validado y confirmado por lote."
            if batch
            else "GitHub REST API, solo lectura.",
        },
    )
