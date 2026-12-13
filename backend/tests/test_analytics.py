from decimal import Decimal as D
import pytest
from app.analytics import evm, ratio
from conftest import authenticate


def test_known_evm():
    result = evm(D(1000), D(500), D(400), D(450))
    assert result["cv"] == -50
    assert result["sv"] == -100
    assert result["cpi"] == pytest.approx(400 / 450)
    assert result["spi"] == 0.8
    assert result["eac"] == pytest.approx(1125)
    assert result["etc"] == pytest.approx(675)
    assert result["vac"] == pytest.approx(-125)
    assert result["tcpi"] == pytest.approx(600 / 550)
    assert result["eac_atypical"] == 1050
    assert result["eac_combined"] == pytest.approx(1293.75)


def test_zero_denominators_are_unavailable():
    r = evm(D(1000), D(0), D(0), D(0))
    assert all(r[k] is None for k in ("cpi", "spi", "eac", "etc", "vac", "cost_variance_pct"))
    assert ratio(0, 10) == 0


def test_ratio_of_sums_and_filters(client):
    authenticate(client)
    data = client.get("/api/dashboard").json()
    rows = data["projects"]
    assert len(rows) == 12
    assert len(data["history"]) == 12
    assert data["summary"]["cpi"] == pytest.approx(
        sum(p["ev"] for p in rows) / sum(p["ac"] for p in rows)
    )
    selected = client.get("/api/dashboard?department=Datos").json()
    assert all(p["department"] == "Datos" for p in selected["projects"])
    assert selected["summary"]["ev"] == sum(p["ev"] for p in selected["projects"])
    assert client.get("/api/dashboard?currency=USD").json()["summary"]["cpi"] is None


def test_date_cutoff_and_flows(client):
    authenticate(client)
    early = client.get("/api/dashboard?end=2026-03-31").json()
    late = client.get("/api/dashboard").json()
    assert len(early["history"]) == 3
    assert early["summary"]["ev"] < late["summary"]["ev"]
    assert early["summary"]["completed"] < late["summary"]["completed"]
    assert client.get("/api/dashboard?start=bad").status_code == 422
    assert client.get("/api/dashboard?start=2027-01-01&end=2026-01-01").status_code == 422


def test_reproducible_counts(client):
    authenticate(client)
    r = client.get("/api/system").json()
    assert (r["projects"], r["snapshots"], r["activities"]) == (12, 144, 288)


def test_empty_selection(client):
    authenticate(client)
    data = client.get("/api/dashboard?project=unknown").json()
    assert data["projects"] == []
    assert data["summary"]["otd"] is None
    assert data["summary"]["cpi"] is None


def test_history_matches_each_persisted_cutoff(client):
    """A chart must not reshape stored history to match a visual reference."""
    authenticate(client)
    history = client.get("/api/dashboard").json()["history"]
    previous = {"pv": 0, "ev": 0, "ac": 0}
    for point in history:
        cutoff = client.get("/api/dashboard", params={"end": point["date"]}).json()
        for key in ("pv", "ev", "ac"):
            assert point[key] == pytest.approx(cutoff["summary"][key])
            assert point["period_" + key] == pytest.approx(point[key] - previous[key])
        previous = point


def test_github_requires_token_and_repository(client, monkeypatch):
    authenticate(client)
    monkeypatch.setenv("GITHUB_TOKEN", "test-token-never-used")
    monkeypatch.delenv("GITHUB_REPOSITORY", raising=False)
    assert client.get("/api/integrations").json()["github"]["configured"] is False
    monkeypatch.setenv("GITHUB_REPOSITORY", "example/repo")
    assert client.get("/api/integrations").json()["github"]["configured"] is True
