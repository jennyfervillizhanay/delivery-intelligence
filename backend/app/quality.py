"""Independent quality rules; rejected import rows never stand for warehouse quality."""

from collections import Counter
from decimal import Decimal
from .analytics_helpers import safe_date


def assess_records(snapshots, activities, projects):
    ids = {p.id for p in projects}
    seen_snapshots = Counter((s.project_id, s.date) for s in snapshots)
    seen_activities = Counter(a.id for a in activities)
    records, checks = (
        [],
        {key: 0 for key in ("completeness", "validity", "uniqueness", "consistency")},
    )
    for entity, rows in (("Snapshot", snapshots), ("Entregable", activities)):
        for row in rows:
            failed_rules = []
            affected = set()
            if entity == "Snapshot":
                required = {
                    "project_id": row.project_id,
                    "date": row.date,
                    "bac": row.bac,
                    "pv": row.pv,
                    "ev": row.ev,
                    "ac": row.ac,
                    "source": row.source,
                }
                complete = all(value is not None and value != "" for value in required.values())
                amounts = [row.bac, row.pv, row.ev, row.ac]
                valid = safe_date(row.date) is not None and all(
                    isinstance(v, Decimal) and v.is_finite() and v >= 0 for v in amounts
                )
                unique = seen_snapshots[(row.project_id, row.date)] == 1
                consistent = (
                    valid and row.ev <= row.bac and row.pv <= row.bac and row.project_id in ids
                )
                key = f"{row.project_id}/{row.date}"
            else:
                required = {
                    "project_id": row.project_id,
                    "name": row.name,
                    "created": row.created,
                    "due": row.due,
                }
                complete = all(value is not None and value != "" for value in required.values())
                dates = [
                    safe_date(v) for v in (row.created, row.started, row.due, row.completed) if v
                ]
                valid = all(dates) and len(dates) >= 2
                unique = seen_activities[row.id] == 1
                consistent = bool(
                    valid
                    and row.project_id in ids
                    and row.due >= row.created
                    and (not row.started or row.started >= row.created)
                    and (not row.completed or row.completed >= (row.started or row.created))
                )
                key = str(row.id)
            result = dict(
                completeness=complete,
                validity=bool(valid),
                uniqueness=unique,
                consistency=consistent,
            )
            affected.update(k for k, v in required.items() if v is None or v == "")
            if not valid:
                if entity == "Snapshot":
                    if safe_date(row.date) is None:
                        affected.add("date")
                    affected.update(
                        k
                        for k in ("bac", "pv", "ev", "ac")
                        if not isinstance(getattr(row, k), Decimal)
                        or not getattr(row, k).is_finite()
                        or getattr(row, k) < 0
                    )
                else:
                    affected.update(
                        k
                        for k in ("created", "started", "due", "completed")
                        if getattr(row, k) and safe_date(getattr(row, k)) is None
                    )
            if not unique:
                affected.update(("project_id", "date") if entity == "Snapshot" else ("id",))
            if not consistent:
                affected.update(
                    ("project_id", "pv", "ev", "bac")
                    if entity == "Snapshot"
                    else ("project_id", "created", "started", "due", "completed")
                )
            for rule, passed in result.items():
                checks[rule] += int(passed)
                if not passed:
                    failed_rules.append(
                        {
                            "completeness": "Completitud",
                            "validity": "Validez",
                            "uniqueness": "Unicidad",
                            "consistency": "Consistencia",
                        }[rule]
                    )
            if failed_rules:
                records.append(
                    dict(
                        entity=entity,
                        key=key,
                        project=row.project_id,
                        fields=sorted(affected),
                        message="Incumple: " + ", ".join(failed_rules),
                    )
                )
    total = len(snapshots) + len(activities)
    return dict(
        total=total,
        valid=total - len(records),
        rejected=len(records),
        rate=(total - len(records)) * 100 / total if total else None,
        denominator="Snapshots disponibles hasta el corte y entregables con vencimiento o finalización en el periodo; campos opcionales ausentes no son errores.",
        rules={
            k: dict(passed=v, total=total, rate=v * 100 / total if total else None)
            for k, v in checks.items()
        },
        issues=records,
    )


def import_quality(batches, selected_ids, start, end):
    accepted = []
    rejected = []
    for batch in batches:
        for row in batch.rows:
            if (selected_ids is None or row.get("project_id") in selected_ids) and start <= row.get(
                "date", ""
            ) <= end:
                accepted.append((batch, row))
        for issue in batch.issues:
            row = issue.get("normalized", issue.get("data", {}))
            # Missing/unknown identity or date remains visible for correction in the global quality screen.
            if selected_ids is None or (
                row.get("project_id") in selected_ids
                and (not safe_date(row.get("date")) or start <= row["date"] <= end)
            ):
                rejected.append(
                    dict(batch=batch.id, filename=batch.filename, created=batch.created, **issue)
                )
    total = len(accepted) + len(rejected)
    return dict(
        valid=len(accepted),
        rejected=len(rejected),
        total=total,
        rate=len(accepted) * 100 / total if total else None,
        duplicates=sum(i["kind"] == "Duplicado" for i in rejected),
        warnings=sum(len(row.get("warnings", [])) for _, row in accepted),
        issues=rejected,
        denominator="Filas de lotes de validación en el alcance seleccionado; cada evaluación se cuenta una vez por lote. No equivale a calidad analítica global.",
    )
