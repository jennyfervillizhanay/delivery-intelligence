"""Idempotent installation and deterministic demo seed (seed 42)."""

import os
import random
from datetime import date, timedelta
from decimal import Decimal
from sqlalchemy import select
from argon2 import PasswordHasher
from .db import SessionLocal
from .models import User, Project, Snapshot, Activity


def seed(db):
    if db.scalar(select(Project.id).limit(1)):
        return
    rng = random.Random(42)
    names = [
        "Atlas · Migración cloud",
        "Nexo · Portal de clientes",
        "Core · Renovación ERP",
        "DataHub · Gobierno del dato",
        "Orion · Analítica avanzada",
        "Nébula · Ciberseguridad",
        "Pulse · Experiencia digital",
        "Vector · Automatización",
        "Prisma · Plataforma de datos",
        "Atenea · Integración financiera",
        "Faro · Observabilidad",
        "Nodo · API corporativa",
    ]
    departments = ["Tecnología", "Operaciones", "Finanzas", "Datos", "Experiencia digital"]
    statuses = [
        "En curso",
        "En riesgo",
        "Con desviación",
        "Planificado",
        "En curso",
        "En curso",
        "En riesgo",
        "Cerrado",
        "En curso",
        "En curso",
        "Planificado",
        "En curso",
    ]
    for i, name in enumerate(names):
        pid = f"DI-{i + 1:03}"
        db.add(
            Project(
                id=pid,
                name=name,
                department=departments[i % 5],
                program="Transformación digital" if i % 2 == 0 else "Excelencia operativa",
                owner=f"Responsable {i + 1:02}",
                status=statuses[i],
                currency="EUR",
            )
        )
        db.flush()
        bac = Decimal(120000 + i * 23000)
        plan = Decimal("0.78") if i not in (3, 10) else Decimal("0")
        actual = [
            Decimal(x)
            for x in (
                "0.82",
                "0.61",
                "0.69",
                "0",
                "0.81",
                "0.77",
                "0.62",
                "1",
                "0.8",
                "0.76",
                "0",
                "0.79",
            )
        ][i]
        if i == 7:
            plan = Decimal(1)
        cost_ratio = [
            Decimal(x)
            for x in (
                "1.12",
                ".89",
                ".94",
                "1",
                "1.08",
                "1.02",
                ".91",
                "1.04",
                "1.06",
                ".98",
                "1",
                "1.03",
            )
        ][i]
        for month in range(1, 13):
            factor = Decimal(month) / 12
            ev = (bac * actual * factor).quantize(Decimal(".01"))
            db.add(
                Snapshot(
                    project_id=pid,
                    date=date(2026, month, 28).isoformat(),
                    bac=bac,
                    pv=(bac * plan * factor).quantize(Decimal(".01")),
                    ev=ev,
                    ac=(ev / cost_ratio).quantize(Decimal(".01")),
                )
            )
        for j in range(24):
            created = date(2026, 1, 1) + timedelta(days=j * 12)
            started = created + timedelta(days=rng.randint(1, 5))
            due = created + timedelta(days=14)
            completed = (
                due + timedelta(days=rng.choice([-5, -3, -1, 0, 0, 2, 6]))
                if j < 20 and i not in (3, 10)
                else None
            )
            db.add(
                Activity(
                    project_id=pid,
                    name=f"Entregable {j + 1:02}",
                    created=created.isoformat(),
                    started=started.isoformat() if i not in (3, 10) else None,
                    due=due.isoformat(),
                    completed=completed.isoformat() if completed else None,
                    milestone=j % 6 == 0,
                )
            )
    db.commit()


def main():
    with SessionLocal() as db:
        if not db.scalar(select(User.id).limit(1)):
            password = os.environ.get("BOOTSTRAP_PASSWORD")
            if not password or len(password) < 14:
                raise RuntimeError("BOOTSTRAP_PASSWORD debe tener al menos 14 caracteres.")
            db.add(
                User(
                    email="admin@delivery.local",
                    name="Jennyfer Villizhañay",
                    first_name="Jennyfer",
                    last_name="Villizhañay",
                    password_hash=PasswordHasher().hash(password),
                )
            )
            db.commit()
        seed(db)
        from .sources import ensure_sources

        ensure_sources(db)
        db.commit()


if __name__ == "__main__":
    main()
