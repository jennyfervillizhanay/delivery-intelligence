"""Reproducible star-schema exchange, with one row per declared grain."""

import csv
from datetime import date
from io import BytesIO, StringIO
from zipfile import ZipFile, ZIP_DEFLATED
from sqlalchemy import select
from .models import Project, Snapshot, Activity
from .reports import safe
from .analytics_helpers import source_key


def dimensional_export(db, selected):
    query = select(Project).where(Project.currency == selected["currency"])
    projects = db.scalars(query.order_by(Project.id)).all()
    for key in ("department", "project", "status", "program"):
        value = selected[key]
        if value:
            attr = "id" if key == "project" else key
            projects = [p for p in projects if getattr(p, attr) in value.split(",")]
    from .analytics import dashboard

    visible = {p["id"] for p in dashboard(db, **selected)["projects"]}
    projects = [p for p in projects if p.id in visible]
    ids = [p.id for p in projects]
    snapshots = (
        db.scalars(
            select(Snapshot)
            .where(
                Snapshot.project_id.in_(ids),
                Snapshot.date >= selected["start"],
                Snapshot.date <= selected["end"],
            )
            .order_by(Snapshot.project_id, Snapshot.date)
        ).all()
        if ids
        else []
    )
    if selected["source"]:
        sources = set(selected["source"].split(","))
        snapshots = [s for s in snapshots if source_key(s.source) in sources]
    activities = (
        db.scalars(select(Activity).where(Activity.project_id.in_(ids))).all() if ids else []
    )
    activities = [
        a
        for a in activities
        if (a.completed and selected["start"] <= a.completed <= selected["end"])
        or selected["start"] <= a.due <= selected["end"]
    ]
    dates = sorted(
        {s.date for s in snapshots}
        | {d for a in activities for d in (a.created, a.started, a.due, a.completed) if d}
    )
    files = {
        "dim_project.csv": (
            ["project_id", "project", "department", "program", "status", "currency"],
            [[p.id, p.name, p.department, p.program, p.status, p.currency] for p in projects],
        ),
        "dim_date.csv": (
            ["date", "year", "quarter", "month", "day"],
            [
                [
                    d,
                    date.fromisoformat(d).year,
                    (date.fromisoformat(d).month - 1) // 3 + 1,
                    date.fromisoformat(d).month,
                    date.fromisoformat(d).day,
                ]
                for d in dates
            ],
        ),
        "fact_performance.csv": (
            [
                "project_id",
                "date",
                "bac",
                "pv",
                "ev",
                "ac",
                "source",
                "imported_at",
                "calculation_version",
            ],
            [
                [
                    s.project_id,
                    s.date,
                    s.bac,
                    s.pv,
                    s.ev,
                    s.ac,
                    s.source,
                    s.imported_at,
                    s.calculation_version,
                ]
                for s in snapshots
            ],
        ),
        "fact_delivery.csv": (
            [
                "activity_id",
                "project_id",
                "created_date",
                "started_date",
                "due_date",
                "completed_date",
                "milestone",
                "on_time",
            ],
            [
                [
                    a.id,
                    a.project_id,
                    a.created,
                    a.started,
                    a.due,
                    a.completed,
                    int(a.milestone),
                    int(a.completed <= a.due) if a.completed else None,
                ]
                for a in activities
            ],
        ),
    }
    out = BytesIO()
    with ZipFile(out, "w", compression=ZIP_DEFLATED) as archive:
        for name, (headers, rows) in files.items():
            buffer = StringIO()
            writer = csv.writer(buffer)
            writer.writerow(headers)
            writer.writerows([[safe(cell) for cell in row] for row in rows])
            archive.writestr(name, buffer.getvalue().encode("utf-8-sig"))
    return out.getvalue()
