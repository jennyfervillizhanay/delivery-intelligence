from io import BytesIO
from openpyxl import Workbook, load_workbook
import pytest
from conftest import authenticate
from app.etl import parse_file
from app.reports import safe

HEADER = "project_id,date,bac,pv,ev,ac,currency\n"
VALID = "DI-001,2026-12-29,120000,100000,99000,95000,EUR\n"


def test_import_idempotence_and_quality(client):
    headers = authenticate(client)
    content = HEADER + VALID + VALID + "DI-001,invalid,120000,1,1,1,EUR\n"
    r = client.post(
        "/api/imports/validate",
        headers=headers,
        files={"file": ("snapshots.csv", content.encode(), "text/csv")},
    )
    assert r.status_code == 200, r.text
    batch = r.json()
    assert (batch["valid"], batch["rejected"]) == (1, 2)
    path = "/api/imports/" + batch["id"] + "/confirm"
    assert client.post(path, headers=headers).json()["inserted"] == 1
    assert client.post(path, headers=headers).json()["idempotent"] is True
    assert client.get("/api/system").json()["snapshots"] == 145
    q = client.get("/api/dashboard").json()["quality"]
    assert q["total"] == 3
    assert q["rate"] == pytest.approx(100 / 3)


@pytest.mark.parametrize(
    "row",
    [
        "DI-001,2026-12-29,1000,1,1,1,USD",
        "DI-001,2026-12-29,1000,1001,1,1,EUR",
        "DI-001,2026-12-29,1000,1,1,-1,EUR",
        "DI-001,2026-12-29,1000,1,1,NaN,EUR",
        "DI-001,2026-12-29,1000,1,1,1.001,EUR",
        ",2026-12-29,1000,1,1,1,EUR",
        "DI-001,2026-12-28,1000,1,1,1,EUR",
    ],
)
def test_invalid_financial_rows(client, row):
    headers = authenticate(client)
    r = client.post(
        "/api/imports/validate",
        headers=headers,
        files={"file": ("bad.csv", (HEADER + row).encode(), "text/csv")},
    )
    assert r.status_code == 200
    assert r.json()["rejected"] == 1
    assert r.json()["valid"] == 0


def test_xlsx_mapping(client):
    headers = authenticate(client)
    book = Workbook()
    book.active.append(["proyecto", "date", "bac", "pv", "ev", "ac", "currency"])
    book.active.append(["DI-001", "2026-12-29", 120000, 100000, 99000, 95000, "EUR"])
    out = BytesIO()
    book.save(out)
    r = client.post(
        "/api/imports/validate",
        headers=headers,
        files={"file": ("test.xlsx", out.getvalue(), "application/octet-stream")},
        data={"mapping": '{"project_id":"proyecto"}'},
    )
    assert r.status_code == 200
    assert r.json()["valid"] == 1
    assert (
        client.post(
            "/api/imports/inspect",
            headers=headers,
            files={"file": ("x.exe", b"no", "application/octet-stream")},
        ).status_code
        == 422
    )


def test_real_exports_and_filtered_totals(client):
    authenticate(client)
    data = client.get("/api/dashboard?project=DI-001").json()
    r = client.get("/api/reports/xlsx?project=DI-001")
    assert r.status_code == 200
    book = load_workbook(BytesIO(r.content), data_only=True)
    assert book["Portafolio"].max_row == 2
    assert book["Portafolio"]["E2"].value == data["summary"]["bac"]
    assert book["Portafolio"]["H2"].value == data["summary"]["ac"]
    assert len(book["Portafolio"].tables) == 1
    assert book["Históricos"].max_row == 13
    assert client.get("/api/reports/pdf").content.startswith(b"%PDF-")
    assert client.get("/api/reports/csv").content.startswith(b"\xef\xbb\xbf")
    assert client.get("/api/reports/unknown").status_code == 404


def test_file_limit_and_formula_protection():
    from fastapi import HTTPException

    with pytest.raises(HTTPException):
        parse_file(b"x" * 5_000_001, "large.csv")
    assert safe('=HYPERLINK("x")').startswith("'")
    assert safe("  +SUM(1,2)").startswith("'")
    assert safe(-120) == -120


def test_dimensional_grain_and_permissions(client):
    from zipfile import ZipFile
    import csv
    from io import StringIO

    authenticate(client)
    result = client.get("/api/datasets/star-schema?project=DI-001")
    assert result.status_code == 200
    with ZipFile(BytesIO(result.content)) as archive:
        assert len(archive.namelist()) == 4
        rows = list(
            csv.DictReader(StringIO(archive.read("fact_performance.csv").decode("utf-8-sig")))
        )
        assert len(rows) == 12
        assert len({(r["project_id"], r["date"]) for r in rows}) == 12
        assert all(r["project_id"] == "DI-001" for r in rows)
    authenticate(client, "reader@test.local")
    assert client.get("/api/datasets/star-schema").status_code == 403


def test_workbook_formulas_and_threshold_preferences(client):
    headers = authenticate(client)
    result = client.get("/api/reports/xlsx")
    book = load_workbook(BytesIO(result.content), data_only=False)
    assert book["Cálculo EVM"]["F2"].value == "=D2-E2"
    assert "IF(E2=0" in book["Cálculo EVM"]["H2"].value
    assert book["Rendimiento operativo"]["D2"].number_format == "0.0%"
    before = len(client.get("/api/dashboard").json()["alerts"])
    assert (
        client.patch(
            "/api/preferences", headers=headers, json={"cpi_threshold": 1.2, "spi_threshold": 1.2}
        ).status_code
        == 200
    )
    after = len(client.get("/api/dashboard").json()["alerts"])
    assert after > before


def test_threshold_alert_acknowledgement(client):
    headers = authenticate(client)
    client.patch(
        "/api/preferences", headers=headers, json={"cpi_threshold": 1.2, "spi_threshold": 1.2}
    )
    alerts = client.get("/api/dashboard").json()["alerts"]
    custom = next(a for a in alerts if a["value"] > 1)
    assert (
        client.post(
            "/api/alerts/acknowledge", headers=headers, json={"key": custom["key"]}
        ).status_code
        == 200
    )
    assert (
        next(a for a in client.get("/api/dashboard").json()["alerts"] if a["key"] == custom["key"])[
            "acknowledged"
        ]
        is True
    )


def test_untrusted_xlsx_xml_is_rejected(client):
    from zipfile import ZipFile, ZIP_DEFLATED

    headers = authenticate(client)
    book = Workbook()
    book.active.append(["project_id", "date", "bac", "pv", "ev", "ac", "currency"])
    source = BytesIO()
    book.save(source)
    target = BytesIO()
    with (
        ZipFile(BytesIO(source.getvalue())) as original,
        ZipFile(target, "w", ZIP_DEFLATED) as changed,
    ):
        for entry in original.infolist():
            value = original.read(entry.filename)
            if entry.filename == "xl/worksheets/sheet1.xml":
                value = b'<?xml version="1.0"?><!DOCTYPE worksheet [<!ENTITY attack "expanded">]><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>&attack;</sheetData></worksheet>'
            changed.writestr(entry.filename, value)
    response = client.post(
        "/api/imports/inspect",
        headers=headers,
        files={"file": ("unsafe.xlsx", target.getvalue(), "application/octet-stream")},
    )
    assert response.status_code == 422
