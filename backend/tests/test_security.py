from conftest import authenticate


def test_auth_csrf_logout(client):
    assert client.get("/api/dashboard").status_code == 401
    assert (
        client.post(
            "/api/auth/login", json={"email": "nobody@test.local", "password": "wrong"}
        ).status_code
        == 401
    )
    headers = authenticate(client)
    assert (
        "HttpOnly"
        in client.cookies.jar._cookies["testserver.local"]["/api"]["delivery_session"]._rest
    )
    assert client.patch("/api/profile", json={"name": "Nuevo", "title": "PMO"}).status_code == 403
    assert (
        client.patch(
            "/api/profile",
            headers=headers | {"Origin": "https://evil.example"},
            json={"name": "Nuevo", "title": "PMO"},
        ).status_code
        == 403
    )
    assert client.post("/api/auth/logout", headers=headers).status_code == 200
    assert client.get("/api/dashboard").status_code == 401


def test_reader_permissions_server_enforced(client):
    headers = authenticate(client, "reader@test.local")
    assert client.get("/api/dashboard").status_code == 200
    assert client.get("/api/reports/pdf").status_code == 403
    assert client.get("/api/admin/users").status_code == 403
    assert (
        client.post(
            "/api/imports/inspect", headers=headers, files={"file": ("a.csv", b"x\n1", "text/csv")}
        ).status_code
        == 403
    )


def test_profile_preferences_and_password(client):
    headers = authenticate(client)
    r = client.patch(
        "/api/profile",
        headers=headers,
        json={"name": "Nombre persistente", "title": "Analista", "role": "Hacker"},
    )
    assert r.status_code == 200
    assert r.json()["role"] == "Administrador"
    assert client.get("/api/auth/me").json()["user"]["name"] == "Nombre persistente"
    assert (
        client.patch(
            "/api/preferences", headers=headers, json={"theme": "dark", "collapsed": True}
        ).status_code
        == 200
    )
    assert client.get("/api/auth/me").json()["user"]["preferences"]["theme"] == "dark"
    assert (
        client.post(
            "/api/profile/password",
            headers=headers,
            json={"current": "wrong", "new": "A-secure-new-test-value"},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/profile/password",
            headers=headers,
            json={"current": "Test-only-secret-42!", "new": "A-secure-new-test-value"},
        ).status_code
        == 200
    )
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "admin@test.local", "password": "A-secure-new-test-value"},
        ).status_code
        == 200
    )


def test_invalid_photo_and_rate_limit(client):
    headers = authenticate(client)
    assert (
        client.post(
            "/api/profile/photo",
            headers=headers,
            files={"file": ("x.svg", b"<svg/>", "image/svg+xml")},
        ).status_code
        == 422
    )
    for _ in range(8):
        client.post("/api/auth/login", json={"email": "admin@test.local", "password": "wrong"})
    assert (
        client.post(
            "/api/auth/login", json={"email": "admin@test.local", "password": "wrong"}
        ).status_code
        == 429
    )


def test_create_user_and_integration_not_configured(client):
    headers = authenticate(client)
    r = client.post(
        "/api/admin/users",
        headers=headers,
        json={
            "name": "Analista prueba",
            "email": "analyst@test.local",
            "role": "Analista",
            "password": "Long-test-only-value-42",
        },
    )
    assert r.status_code == 200
    assert "password_hash" not in r.json()
    assert client.post("/api/integrations/github/sync", headers=headers).status_code == 409
    assert client.get("/api/integrations").json()["github"]["configured"] is False


def test_github_pagination_excludes_pull_requests(client, monkeypatch):
    import httpx
    from app import main

    headers = authenticate(client)
    monkeypatch.setenv("GITHUB_TOKEN", "test-only-token")
    monkeypatch.setenv("GITHUB_REPOSITORY", "example/demo")

    class MockClient:
        def __init__(self, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            pass

        def get(self, url, params):
            return httpx.Response(
                200,
                json=[
                    {
                        "id": 123,
                        "number": 1,
                        "title": "Incidencia prueba",
                        "state": "open",
                        "html_url": "https://github.com/example/demo/issues/1",
                    },
                    {"id": 124, "pull_request": {}},
                ],
            )

    monkeypatch.setattr(main.httpx, "Client", MockClient)
    first = client.post("/api/integrations/github/sync", headers=headers)
    assert first.json()["synced"] == 1
    assert client.post("/api/integrations/github/sync", headers=headers).json()["synced"] == 1
    assert client.get("/api/integrations").json()["github"]["issues"] == 1
