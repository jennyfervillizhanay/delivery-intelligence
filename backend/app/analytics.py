from datetime import date
from decimal import Decimal
from statistics import median
from sqlalchemy import select
from .models import Project, Snapshot, Activity, ImportBatch, Acknowledgement


def ratio(n, d):
    return float(n / d) if d else None


def evm(bac, pv, ev, ac):
    cpi, spi = ratio(ev, ac), ratio(ev, pv)
    eac = bac * ac / ev if ev and ac else None
    combined = ac + (bac - ev) * ac * pv / (ev * ev) if ev and ac and pv else None
    return {
        **{
            k: float(v)
            for k, v in dict(
                bac=bac, pv=pv, ev=ev, ac=ac, cv=ev - ac, sv=ev - pv, remaining=bac - ac
            ).items()
        },
        "cpi": cpi,
        "spi": spi,
        "eac": float(eac) if eac else None,
        "etc": float(eac - ac) if eac else None,
        "vac": float(bac - eac) if eac else None,
        "tcpi": ratio(bac - ev, bac - ac) if bac > ac else None,
        "eac_atypical": float(ac + bac - ev),
        "eac_combined": float(combined) if combined else None,
        "cost_variance_pct": ratio(ev - ac, ev),
    }


def operational(activities, start, end):
    eligible = [a for a in activities if a.completed and start <= a.completed <= end]
    ontime = [a for a in eligible if a.completed <= a.due]
    lead = [
        (date.fromisoformat(a.completed) - date.fromisoformat(a.created)).days for a in eligible
    ]
    cycle = [
        (date.fromisoformat(a.completed) - date.fromisoformat(a.started)).days
        for a in eligible
        if a.started
    ]
    milestones = [a for a in activities if a.milestone and start <= a.due <= end]
    achieved = [
        a for a in milestones if a.completed and a.completed <= a.due and a.completed <= end
    ]
    return dict(
        otd=ratio(len(ontime) * 100, len(eligible)),
        completed=len(eligible),
        ontime=len(ontime),
        throughput=len(eligible),
        lead_time=median(lead) if lead else None,
        cycle_time=median(cycle) if cycle else None,
        lead_distribution=lead,
        cycle_distribution=cycle,
        milestones=len(milestones),
        milestones_ontime=len(achieved),
        milestone_rate=ratio(len(achieved) * 100, len(milestones)),
        overdue=sum(
            1 for a in activities if a.due <= end and (not a.completed or a.completed > end)
        ),
    )


def dashboard(
    db,
    start="2026-01-01",
    end="2026-12-31",
    department="",
    project="",
    status="",
    program="",
    currency="EUR",
    cpi_threshold=0.95,
    spi_threshold=0.95,
):
    projects = db.scalars(
        select(Project).where(Project.currency == currency).order_by(Project.id)
    ).all()
    projects = [
        p
        for p in projects
        if (not department or p.department in department.split(","))
        and (not project or p.id in project.split(","))
        and (not status or p.status in status.split(","))
        and (not program or p.program in program.split(","))
    ]
    ids = [p.id for p in projects]
    snapshots = (
        db.scalars(
            select(Snapshot)
            .where(Snapshot.project_id.in_(ids), Snapshot.date <= end)
            .order_by(Snapshot.date)
        ).all()
        if ids
        else []
    )
    # Stocks are taken as of end; period only scopes flows and the visible curve.
    latest = {s.project_id: s for s in snapshots}
    activities = (
        db.scalars(select(Activity).where(Activity.project_id.in_(ids))).all() if ids else []
    )
    rows = []
    for p in projects:
        s = latest.get(p.id)
        if not s:
            continue
        row = dict(
            id=p.id,
            name=p.name,
            department=p.department,
            program=p.program,
            owner=p.owner,
            status=p.status,
            currency=p.currency,
            date=s.date,
            source=s.source,
        )
        row.update(evm(s.bac, s.pv, s.ev, s.ac))
        row.update(operational([a for a in activities if a.project_id == p.id], start, end))
        row["planned_pct"] = ratio(s.pv * 100, s.bac)
        row["actual_pct"] = ratio(s.ev * 100, s.bac)
        rows.append(row)
    totals = {
        k: sum((getattr(s, k) for s in latest.values()), Decimal(0))
        for k in ("bac", "pv", "ev", "ac")
    }
    summary = evm(**totals)
    summary.update(operational(activities, start, end))
    history = []
    for when in sorted(set(s.date for s in snapshots if start <= s.date <= end)):
        point = {s.project_id: s for s in snapshots if s.date <= when}
        history.append(
            dict(
                date=when,
                **{
                    k: float(sum((getattr(s, k) for s in point.values()), Decimal(0)))
                    for k in ("pv", "ev", "ac")
                },
            )
        )
    counts = {
        state: sum(p.status == state for p in projects)
        for state in ("En curso", "Planificado", "En riesgo", "Con desviación", "Cerrado")
    }
    acknowledged = set(db.scalars(select(Acknowledgement.key)).all())
    alerts = []
    for row in rows:
        for metric in ("cpi", "spi"):
            threshold = cpi_threshold if metric == "cpi" else spi_threshold
            if row[metric] is not None and row[metric] < threshold:
                key = f"{row['id']}:{metric}:{row['date']}"
                alerts.append(
                    dict(
                        key=key,
                        project=row["id"],
                        name=row["name"],
                        metric=metric.upper(),
                        value=row[metric],
                        threshold=threshold,
                        severity="Alta" if row[metric] < 0.9 else "Media",
                        date=row["date"],
                        acknowledged=key in acknowledged,
                    )
                )
    batches = db.scalars(select(ImportBatch).order_by(ImportBatch.created.desc())).all()
    valid = sum(len(b.rows) for b in batches)
    rejected = sum(len(b.issues) for b in batches)
    quality = dict(
        valid=valid,
        rejected=rejected,
        total=valid + rejected,
        rate=ratio(valid * 100, valid + rejected),
        synthetic_snapshots=len(snapshots),
        denominator="Filas validadas en importaciones; cada fila se cuenta una vez. No incluye la semilla sintética.",
        issues=[dict(batch=b.id, filename=b.filename, **i) for b in batches for i in b.issues],
    )
    return dict(
        summary=summary,
        projects=rows,
        history=history,
        statuses=counts,
        alerts=alerts,
        quality=quality,
        reference=max((s.date for s in latest.values()), default=None),
        currency=currency,
        filters={
            "start": start,
            "end": end,
            "department": department,
            "project": project,
            "status": status,
            "program": program,
            "currency": currency,
        },
    )
