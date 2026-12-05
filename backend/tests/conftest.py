import os
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.db import Base, get_db
from app.main import app
from app.bootstrap import seed
from app.models import User
from app.security import hasher, attempts


@pytest.fixture()
def client():
    test_url = os.environ.get("TEST_DATABASE_URL")
    if test_url:
        if not test_url.endswith("/delivery_test"):
            raise RuntimeError("Las pruebas PostgreSQL requieren la base aislada delivery_test.")
        engine = create_engine(test_url)
        Base.metadata.drop_all(engine)
    else:
        engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    with factory() as db:
        db.add(
            User(
                email="admin@test.local",
                name="Admin prueba",
                password_hash=hasher.hash("Test-only-secret-42!"),
            )
        )
        db.add(
            User(
                email="reader@test.local",
                name="Consulta",
                role="Usuario de consulta",
                password_hash=hasher.hash("Test-only-secret-42!"),
            )
        )
        db.commit()
        seed(db)

    def override():
        with factory() as session:
            yield session

    app.dependency_overrides[get_db] = override
    attempts.clear()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    if test_url:
        Base.metadata.drop_all(engine)
    engine.dispose()


def authenticate(client, email="admin@test.local"):
    response = client.post(
        "/api/auth/login", json={"email": email, "password": "Test-only-secret-42!"}
    )
    assert response.status_code == 200
    return {"X-CSRF-Token": response.json()["csrf"]}
