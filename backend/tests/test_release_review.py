"""Independent release checks; use only the isolated client fixture."""

import csv
from datetime import datetime
from decimal import Decimal
from io import BytesIO, StringIO
from zipfile import ZipFile

import pytest
from openpyxl import load_workbook
from sqlalchemy import select

from app.analytics import operational
from app.db import get_db
from app.main import app
from app.models import Activity, Project, Snapshot
from conftest import authenticate


def isolated_rows():
    sessions = app.dependency_overrides[get_db]()
    try:
        db = next(sessions)
        return (
            list(db.scalars(select(Project))),
            list(db.scalars(select(Snapshot))),
            list(db.scalars(select(Activity))),
        )
    finally:
        sessions.close()


@pytest.mark.parametrize(
    "selection",
    [
        {},
        {"department": "Datos"},
        {"project": "DI-001"},
        {"project": "DI-001,DI-002"},
        {"status": "En riesgo"},
        {"program": "Transformación digital"},
        {"owner": "Responsable 01"},
        {"cpi_max": "0.95"},
        {"end": "2026-03-31"},
        {"start": "2026-06-01", "end": "2026-08-31"},
        {"currency": "USD"},
        {"project": "unknown"},
        {"department": "Tecnología", "source": "demo:42", "cpi_min": "1.1"},
    ],
)
def test_independent_stock_flow_oracle_and_filtered_excel(client, selection):
    authenticate(client)
    projects, snapshots, activities = isolated_rows()
    start, end = selection.get("start", "2026-01-01"), selection.get("end", "2026-12-31")
    candidates = [p for p in projects if p.currency == selection.get("currency", "EUR")]
    for key in ("department", "project", "status", "program", "owner"):
        if selection.get(key):
            candidates = [
                p
                for p in candidates
                if getattr(p, "id" if key == "project" else key) in selection[key].split(",")
            ]
    latest = {}
    for row in sorted(snapshots, key=lambda row: row.date):
        if row.date <= end and any(p.id == row.project_id for p in candidates):
            latest[row.project_id] = row
    if "cpi_min" in selection:
        latest = {
            pid: row
            for pid, row in latest.items()
            if row.ac and row.ev / row.ac >= Decimal(selection["cpi_min"])
        }
    if "cpi_max" in selection:
        latest = {
            pid: row
            for pid, row in latest.items()
            if row.ac and row.ev / row.ac <= Decimal(selection["cpi_max"])
        }
    expected = {
        key: sum((getattr(row, key) for row in latest.values()), Decimal(0))
        for key in ("pv", "ev", "ac")
    }
    data = client.get("/api/dashboard", params=selection).json()
    for key, value in expected.items():
        assert data["summary"][key] == pytest.approx(float(value), rel=0, abs=1e-8)
    assert data["summary"]["cv"] == pytest.approx(
        float(expected["ev"] - expected["ac"]), rel=0, abs=1e-8
    )
    assert data["summary"]["sv"] == pytest.approx(
        float(expected["ev"] - expected["pv"]), rel=0, abs=1e-8
    )
    for key, denominator in (("cpi", "ac"), ("spi", "pv")):
        if expected[denominator]:
            assert data["summary"][key] == pytest.approx(
                float(expected["ev"] / expected[denominator])
            )
        else:
            assert data["summary"][key] is None
    eligible = [
        a
        for a in activities
        if a.project_id in latest and a.completed and start <= a.completed <= end
    ]
    punctual = [a for a in eligible if a.completed <= a.due]
    assert data["summary"]["completed"] == len(eligible)
    assert data["summary"]["ontime"] == len(punctual)
    if eligible:
        assert data["summary"]["otd"] == pytest.approx(100 * len(punctual) / len(eligible))
    else:
        assert data["summary"]["otd"] is None
    preview = client.get(
        "/api/reports/preview", params=selection | {"report_type": "financial"}
    ).json()
    assert {row["id"] for row in preview["rows"]} == set(latest)
    result = client.get("/api/reports/xlsx", params=selection | {"report_type": "financial"})
    assert result.status_code == 200
    workbook = load_workbook(BytesIO(result.content), data_only=True)
    date = workbook["Resumen"]["B2"].value
    expected_date = max((row.date for row in latest.values()), default=None)
    assert (date.strftime("%Y-%m-%d") if isinstance(date, datetime) else date) == expected_date
    details = list(workbook["Detalle"].values)
    for actual, expected_row in zip(details[1:], preview["rows"], strict=True):
        for value, column in zip(actual, preview["columns"], strict=True):
            expected_value = expected_row[column["key"]]
            assert (
                value == pytest.approx(expected_value, rel=0, abs=1e-8)
                if isinstance(expected_value, (int, float))
                else value == expected_value
            )


def test_source_filter_applies_to_dimensional_rows_and_demo_provenance(client):
    headers = authenticate(client)
    result = client.post(
        "/api/imports/validate",
        headers=headers,
        files={
            "file": (
                "qa-import.csv",
                b"project_id,date,bac,pv,ev,ac,currency\nDI-001,2027-01-28,120000,110000,109000,103000,EUR",
                "text/csv",
            )
        },
    ).json()
    assert client.post(f"/api/imports/{result['id']}/confirm", headers=headers).status_code == 200
    selection = {"project": "DI-001", "end": "2027-01-31", "source": "import:" + result["id"]}
    response = client.get("/api/datasets/star-schema", params=selection)
    with ZipFile(BytesIO(response.content)) as archive:
        facts = list(
            csv.DictReader(StringIO(archive.read("fact_performance.csv").decode("utf-8-sig")))
        )
    assert len(facts) == 1
    assert facts[0]["source"] == "Importación " + result["id"]
    assert facts[0]["date"] == "2027-01-28"
    # Financial-only imports do not replace the synthetic project deliverables.
    scoped = client.get("/api/dashboard", params=selection).json()
    assert scoped["simulation"] is True
    assert scoped["reference_simulation"] is False
    assert (
        client.get("/api/dashboard", params={"project": "DI-001", "end": "2027-01-31"}).json()[
            "simulation"
        ]
        is True
    )


def test_operational_boundaries_pending_and_zero_denominator():
    def activity(created, completed, due):
        return Activity(
            created=created, started=None, completed=completed, due=due, milestone=False
        )

    rows = [
        activity("2026-01-01", "2026-01-15", "2026-01-15"),
        activity("2026-01-01", "2026-01-16", "2026-01-15"),
        activity("2026-01-01", None, "2026-01-15"),
        activity("2025-12-01", "2025-12-31", "2026-01-15"),
    ]
    actual = operational(rows, "2026-01-01", "2026-01-31")
    assert actual["completed"] == 2
    assert actual["ontime"] == 1
    assert actual["otd"] == 50
    assert actual["cycle_time"] is None
    assert operational([], "2026-01-01", "2026-01-31")["otd"] is None


def test_session_expiration_server_enforced(client):
    from app.models import Session

    authenticate(client)
    session_generator = app.dependency_overrides[get_db]()
    try:
        db = next(session_generator)
        for session in db.scalars(select(Session)):
            session.expires = 0
        db.commit()
    finally:
        session_generator.close()
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/reports/pdf").status_code == 401


def test_cpi_threshold_equality_and_nulls(client):
    authenticate(client)
    row = client.get("/api/dashboard?project=DI-001").json()["projects"][0]
    result = client.get(
        "/api/dashboard", params={"cpi_min": str(row["cpi"]), "cpi_max": str(row["cpi"])}
    ).json()
    assert "DI-001" in {p["id"] for p in result["projects"]}
    assert all(p["cpi"] == row["cpi"] for p in result["projects"])
    planned = client.get("/api/dashboard?project=DI-004").json()["summary"]
    assert planned["ev"] == planned["pv"] == planned["ac"] == 0
    assert planned["cpi"] is planned["spi"] is planned["otd"] is None


def test_import_only_project_does_not_claim_synthetic_origin(client):
    authenticate(client)
    sessions = app.dependency_overrides[get_db]()
    try:
        db = next(sessions)
        db.add(
            Project(
                id="QA-REAL",
                name="Proyecto de prueba importado",
                department="QA",
                program="QA",
                owner="QA",
                status="En curso",
                currency="EUR",
            )
        )
        db.flush()
        db.add(
            Snapshot(
                project_id="QA-REAL",
                date="2026-03-28",
                bac=100,
                pv=90,
                ev=80,
                ac=75,
                source="Archivo de comprobación",
            )
        )
        db.commit()
    finally:
        sessions.close()
    data = client.get("/api/dashboard?project=QA-REAL&end=2026-03-31").json()
    assert data["simulation"] is False
    assert data["summary"]["cpi"] == pytest.approx(80 / 75)
    result = client.get("/api/reports/xlsx?project=QA-REAL&end=2026-03-31")
    book = load_workbook(BytesIO(result.content), data_only=True)
    assert book["Resumen ejecutivo"]["B3"].value == "Registros importados"


@pytest.mark.parametrize(
    "value,expected",
    [
        (1.005, "1,01"),
        (2.675, "2,68"),
        (-1.005, "-1,01"),
        (1234.5, "1.234,50"),
        (0, "0,00"),
        (None, "No disponible"),
    ],
)
def test_decimal_report_rounding(value, expected):
    from app.formatting import number_label

    assert number_label(value) == expected
