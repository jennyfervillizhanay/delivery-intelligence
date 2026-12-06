from io import BytesIO
from openpyxl import load_workbook
import pytest
from conftest import authenticate


def test_periodic_curve_keeps_previous_cut_outside_visible_range(client):
    authenticate(client)
    all_points = client.get("/api/dashboard?project=DI-001").json()["history"]
    filtered = client.get("/api/dashboard?project=DI-001&start=2026-06-01&end=2026-08-31").json()
    point = filtered["history"][0]
    assert point["date"] == "2026-06-28"
    assert point["period_complete"] is True
    for key in ("pv", "ev", "ac"):
        assert point["period_" + key] == pytest.approx(all_points[5][key] - all_points[4][key])
    assert point["period_ev"] != point["ev"]


def test_quality_scopes_do_not_confuse_rejected_files_with_available_data(client):
    headers = authenticate(client)
    content = b"project_id,date,bac,pv,ev,ac,currency\nNO-EXISTE,2026-12-29,100,50,45,40,EUR"
    assert (
        client.post(
            "/api/imports/validate",
            headers=headers,
            files={"file": ("invalid.csv", content, "text/csv")},
        ).status_code
        == 200
    )
    data = client.get("/api/dashboard").json()
    quality = data["quality"]
    assert quality["rate"] == 0
    assert quality["available"]["rate"] == 100
    assert quality["available"]["total"] == 432
    assert all(rule["passed"] == 432 for rule in quality["available"]["rules"].values())
    assert data["future_reference"] == (data["reference"] > data["current_date"])
    assert data["simulation"] is True


def test_import_origin_first_cut_without_prior_is_unavailable(client):
    headers = authenticate(client)
    content = (
        b"project_id,date,bac,pv,ev,ac,currency\nDI-001,2027-01-28,120000,110000,109000,103000,EUR"
    )
    result = client.post(
        "/api/imports/validate", headers=headers, files={"file": ("new.csv", content, "text/csv")}
    ).json()
    assert result["warnings"] > 0
    assert (
        client.post("/api/imports/" + result["id"] + "/confirm", headers=headers).status_code == 200
    )
    point = client.get(
        "/api/dashboard", params={"end": "2027-12-31", "source": "import:" + result["id"]}
    ).json()["history"][0]
    assert point["period_complete"] is False
    assert point["period_ev"] is None


def test_sources_are_persistent_and_configuration_is_protected(client):
    headers = authenticate(client)
    sources = client.get("/api/sources").json()
    seed = next(s for s in sources if s["id"] == "demo:42")
    github = next(s for s in sources if s["id"] == "github:issues")
    assert seed["records"] == 144
    assert seed["freshness"] == "Escenario simulado"
    assert github["status"] == "Sin configurar"
    result = client.patch(
        "/api/sources/demo:42",
        headers=headers,
        json={"name": "Escenario conservado", "freshness_days": 30},
    )
    assert result.status_code == 200
    assert client.get("/api/sources/demo:42").json()["name"] == "Escenario conservado"
    headers = authenticate(client, "reader@test.local")
    assert (
        client.patch(
            "/api/sources/demo:42", headers=headers, json={"name": "Otro", "freshness_days": 5}
        ).status_code
        == 403
    )


@pytest.mark.parametrize(
    "kind", ["executive", "financial", "operational", "projects", "indicators", "quality"]
)
def test_report_types_preview_formats_and_real_history(client, kind):
    authenticate(client)
    params = {"report_type": kind, "project": "DI-001"}
    preview = client.get("/api/reports/preview", params=params)
    assert preview.status_code == 200, preview.text
    data = preview.json()
    assert data["type"] == kind
    assert all(row.get("id", "DI-001") == "DI-001" for row in data["rows"])
    pdf = client.get("/api/reports/pdf", params=params)
    assert pdf.status_code == 200, pdf.text[:200]
    assert pdf.content.startswith(b"%PDF-")
    excel = client.get("/api/reports/xlsx", params=params)
    assert excel.status_code == 200, excel.text[:200] if not excel.content.startswith(b"PK") else ""
    book = load_workbook(BytesIO(excel.content), data_only=True)
    if kind == "financial":
        row = data["rows"][0]
        sheet = book["Detalle"]
        for column, key in enumerate([c["key"] for c in data["columns"]], 1):
            value = sheet.cell(2, column).value
            if isinstance(row[key], (float, int)):
                assert value == pytest.approx(row[key])
            else:
                assert value == row[key]
    csv = client.get("/api/reports/csv", params=params)
    assert csv.status_code == 200
    assert csv.content.startswith(b"\xef\xbb\xbf")
    history = client.get("/api/reports/history").json()
    assert len(history) == 3
    assert all(r["type"] == kind and r["bytes"] > 0 for r in history)


def test_secondary_filters_have_one_meaning_in_api_preview_and_dataset(client):
    authenticate(client)
    selected = {"department": "Tecnología", "cpi_min": "1.1", "source": "demo:42"}
    dashboard = client.get("/api/dashboard", params=selected).json()
    assert [r["id"] for r in dashboard["projects"]] == ["DI-001"]
    preview = client.get(
        "/api/reports/preview", params=selected | {"report_type": "financial"}
    ).json()
    assert preview["rows"][0]["ev"] == dashboard["summary"]["ev"]
    assert client.get("/api/dashboard?cpi_min=NaN").status_code == 422
    assert client.get("/api/dashboard?cpi_min=2&cpi_max=1").status_code == 422
    assert (
        client.get("/api/reports/preview?report_type=indicators&indicators=secret").status_code
        == 422
    )


def test_personal_profile_preferences_and_session_scoped_acknowledgements(client):
    headers = authenticate(client)
    result = client.patch(
        "/api/profile",
        headers=headers,
        json={
            "name": "Perfil ficticio",
            "first_name": "Alex",
            "last_name": "Prueba",
            "title": "Analista",
        },
    )
    assert result.status_code == 200
    assert client.get("/api/auth/me").json()["user"]["first_name"] == "Alex"
    alert = client.get("/api/dashboard").json()["alerts"][0]
    assert (
        client.post(
            "/api/alerts/acknowledge", headers=headers, json={"key": alert["key"]}
        ).status_code
        == 200
    )
    headers = authenticate(client, "reader@test.local")
    theirs = next(
        a for a in client.get("/api/dashboard").json()["alerts"] if a["key"] == alert["key"]
    )
    assert theirs["acknowledged"] is False
    assert (
        client.post(
            "/api/alerts/acknowledge", headers=headers, json={"key": alert["key"]}
        ).status_code
        == 200
    )
    assert (
        client.patch(
            "/api/preferences",
            headers=headers,
            json={"saved_views": [{"name": "Invalid", "filters": {"__proto__": "unsafe"}}]},
        ).status_code
        == 422
    )


def test_request_limit_precedes_multipart_or_json_parsing(client):
    assert (
        client.post(
            "/api/auth/login",
            content=b"x" * 5_300_001,
            headers={"content-type": "application/json"},
        ).status_code
        == 413
    )


def test_failed_file_parsing_is_traceable_without_changing_records(client):
    headers = authenticate(client)
    before = client.get("/api/system").json()
    result = client.post(
        "/api/imports/inspect",
        headers=headers,
        files={"file": ("malformed.xlsx", b"not-an-excel-file", "application/octet-stream")},
    )
    assert result.status_code == 422
    events = client.get("/api/processing-events").json()
    assert events[0]["filename"] == "malformed.xlsx"
    assert events[0]["status"] == 422
    assert client.get("/api/system").json()["snapshots"] == before["snapshots"]


def test_stream_limit_handles_missing_content_length():
    import asyncio
    from app.limits import RequestSizeLimit

    async def scenario():
        messages = iter(
            [
                {"type": "http.request", "body": b"123456", "more_body": True},
                {"type": "http.request", "body": b"123456", "more_body": False},
            ]
        )
        sent = []

        async def receive():
            return next(messages)

        async def send(message):
            sent.append(message)

        async def downstream(scope, receive, send):
            await receive()
            await receive()
            raise AssertionError("An oversized stream must never reach application processing")

        await RequestSizeLimit(downstream, max_bytes=10)(
            {"type": "http", "headers": []}, receive, send
        )
        assert sent[0]["status"] == 413

    asyncio.run(scenario())
