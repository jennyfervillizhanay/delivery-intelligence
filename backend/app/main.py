import base64
import os
import re
import secrets
import time
import uuid
from datetime import date
from decimal import Decimal
from io import BytesIO
from typing import Annotated
import httpx
from argon2.exceptions import VerificationError
from fastapi import FastAPI, Depends, HTTPException, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from PIL import Image, UnidentifiedImageError
from sqlalchemy import select, func, delete
from sqlalchemy.orm import Session as DBSession
from sqlalchemy.exc import IntegrityError
from .db import get_db
from .models import (
    User,
    Session,
    Project,
    Snapshot,
    Activity,
    ImportBatch,
    Audit,
    Acknowledgement,
    ExternalIssue,
    now,
)
from .security import require, public_user, hasher, digest, COOKIE, attempts, PERMISSIONS
from .analytics import dashboard
from .etl import parse_file, validate_rows, REQUIRED
from .reports import pdf_report, xlsx_report, csv_report

app = FastAPI(
    title="Delivery Intelligence",
    version="0.1.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get(
        "ALLOWED_ORIGINS", "http://localhost:5192,http://127.0.0.1:5192"
    ).split(","),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "X-CSRF-Token"],
)
DB = Annotated[DBSession, Depends(get_db)]
Reader = Annotated[User, Depends(require("read"))]
Importer = Annotated[User, Depends(require("import"))]
Exporter = Annotated[User, Depends(require("export"))]
Admin = Annotated[User, Depends(require("admin"))]


def audit(db, user, action, detail=""):
    db.add(Audit(user_id=user.id, action=action, detail=detail[:500]))


class Login(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=1024)


class Profile(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    title: str = Field(max_length=120)


class Password(BaseModel):
    current: str = Field(max_length=1024)
    new: str = Field(min_length=14, max_length=128)


class Preferences(BaseModel):
    theme: str = Field(default="system", pattern="^(light|dark|system)$")
    collapsed: bool = False
    cpi_threshold: float = Field(default=0.95, ge=0.1, le=2)
    spi_threshold: float = Field(default=0.95, ge=0.1, le=2)
    saved_views: list[dict] = Field(default_factory=list, max_length=20)


@app.get("/api/health")
def health(db: DB):
    db.execute(select(1))
    return {"status": "ok", "version": "0.1.0"}


@app.post("/api/auth/login")
def login(body: Login, request: Request, response: Response, db: DB):
    origin = request.headers.get("origin")
    if origin and origin not in os.environ.get(
        "ALLOWED_ORIGINS", "http://localhost:5192,http://127.0.0.1:5192"
    ).split(","):
        raise HTTPException(403, "Origen no autorizado.")
    key = request.client.host
    # Expire old keys to bound memory without allowing account enumeration.
    cutoff = time.time() - 300
    for old in list(attempts):
        while attempts[old] and attempts[old][0] < cutoff:
            attempts[old].popleft()
        if not attempts[old]:
            del attempts[old]
    if len(attempts[key]) >= 8:
        raise HTTPException(429, "Demasiados intentos. Espera cinco minutos.")
    attempts[key].append(time.time())
    user = db.scalar(select(User).where(User.email == body.email.strip().lower()))
    try:
        if not user:
            hasher.verify(DUMMY_HASH, body.password)
            raise HTTPException(401, "Credenciales incorrectas.")
        hasher.verify(user.password_hash, body.password)
    except VerificationError:
        raise HTTPException(401, "Credenciales incorrectas.") from None
    attempts.pop(key, None)
    token, csrf = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
    db.execute(delete(Session).where(Session.expires < time.time()))
    db.add(
        Session(token_hash=digest(token), user_id=user.id, expires=time.time() + 28800, csrf=csrf)
    )
    audit(db, user, "login")
    db.commit()
    response.set_cookie(
        COOKIE,
        token,
        httponly=True,
        secure=os.environ.get("COOKIE_SECURE") == "true",
        samesite="strict",
        max_age=28800,
        path="/api",
    )
    return {"user": public_user(user), "csrf": csrf}


DUMMY_HASH = hasher.hash(secrets.token_urlsafe(32))


@app.get("/api/auth/me")
def me(request: Request, user: Reader):
    return {"user": public_user(user), "csrf": request.state.session.csrf}


@app.post("/api/auth/logout")
def logout(request: Request, response: Response, db: DB, user: Reader):
    db.delete(request.state.session)
    db.commit()
    response.delete_cookie(COOKIE, path="/api")
    return {"ok": True}


@app.patch("/api/profile")
def profile(body: Profile, db: DB, user: Reader):
    user.name, user.title = body.name.strip(), body.title.strip()
    if len(user.name) < 2:
        raise HTTPException(422, "El nombre debe contener al menos dos caracteres.")
    audit(db, user, "profile.update")
    db.commit()
    return public_user(user)


@app.post("/api/profile/password")
def password(body: Password, request: Request, db: DB, user: Reader):
    try:
        hasher.verify(user.password_hash, body.current)
    except VerificationError:
        raise HTTPException(422, "Contraseña actual incorrecta.") from None
    user.password_hash = hasher.hash(body.new)
    db.execute(
        delete(Session).where(
            Session.user_id == user.id, Session.token_hash != request.state.session.token_hash
        )
    )
    audit(db, user, "password.change")
    db.commit()
    return {"ok": True}


@app.post("/api/profile/photo")
async def photo(file: UploadFile, db: DB, user: Reader):
    raw = await file.read(2_000_001)
    if len(raw) > 2_000_000:
        raise HTTPException(413, "Máximo 2 MB.")
    try:
        image = Image.open(BytesIO(raw))
        if image.format not in ("JPEG", "PNG", "WEBP") or image.width * image.height > 16_000_000:
            raise ValueError()
        image.thumbnail((256, 256))
        output = BytesIO()
        image.convert("RGB").save(output, format="JPEG", quality=85)
    except (ValueError, UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(422, "Imagen no válida. Usa PNG, JPG o WebP.") from None
    user.photo = "data:image/jpeg;base64," + base64.b64encode(output.getvalue()).decode()
    db.commit()
    return public_user(user)


@app.delete("/api/profile/photo")
def remove_photo(db: DB, user: Reader):
    user.photo = None
    db.commit()
    return public_user(user)


@app.patch("/api/preferences")
def preferences(body: Preferences, db: DB, user: Reader):
    if len(str(body.saved_views)) > 20000:
        raise HTTPException(422, "Las vistas guardadas superan el límite.")
    user.preferences = body.model_dump()
    db.commit()
    return public_user(user)


def filters(
    start: str = "2026-01-01",
    end: str = "2026-12-31",
    department: str = "",
    project: str = "",
    status: str = "",
    program: str = "",
    currency: str = "EUR",
):
    try:
        if date.fromisoformat(start) > date.fromisoformat(end) or not re.fullmatch(
            "[A-Z]{3}", currency
        ):
            raise ValueError()
    except ValueError:
        raise HTTPException(422, "Periodo o moneda inválidos.") from None
    return dict(
        start=start,
        end=end,
        department=department,
        project=project,
        status=status,
        program=program,
        currency=currency,
    )


@app.get("/api/dashboard")
def get_dashboard(db: DB, user: Reader, selected: dict = Depends(filters)):
    return dashboard(
        db,
        **selected,
        cpi_threshold=user.preferences.get("cpi_threshold", 0.95),
        spi_threshold=user.preferences.get("spi_threshold", 0.95),
    )


@app.get("/api/catalog")
def catalog(db: DB, user: Reader):
    projects = db.scalars(select(Project).order_by(Project.id)).all()
    return {
        "projects": [{"id": p.id, "name": p.name} for p in projects],
        "departments": sorted(set(p.department for p in projects)),
        "programs": sorted(set(p.program for p in projects)),
        "currencies": sorted(set(p.currency for p in projects)),
        "statuses": sorted(set(p.status for p in projects)),
    }


@app.get("/api/projects/{pid}/activities")
def activities(pid: str, db: DB, user: Reader):
    return [
        {
            k: getattr(a, k)
            for k in ("id", "name", "created", "started", "due", "completed", "milestone")
        }
        for a in db.scalars(select(Activity).where(Activity.project_id == pid)).all()
    ]


@app.post("/api/alerts/acknowledge")
def acknowledge(body: dict, db: DB, user: Reader):
    key = str(body.get("key", ""))
    if key not in {
        a["key"]
        for a in dashboard(
            db,
            cpi_threshold=user.preferences.get("cpi_threshold", 0.95),
            spi_threshold=user.preferences.get("spi_threshold", 0.95),
        )["alerts"]
    }:
        raise HTTPException(404, "Alerta no encontrada.")
    if not db.get(Acknowledgement, key):
        db.add(Acknowledgement(key=key, user_id=user.id))
        audit(db, user, "alert.acknowledge", key)
        db.commit()
    return {"ok": True}


@app.get("/api/imports")
def imports(db: DB, user: Reader):
    return [
        {
            "id": b.id,
            "filename": b.filename,
            "created": b.created,
            "status": b.status,
            "valid": len(b.rows),
            "rejected": len(b.issues),
            "inserted": b.inserted,
        }
        for b in db.scalars(select(ImportBatch).order_by(ImportBatch.created.desc())).all()
    ]


@app.post("/api/imports/inspect")
async def inspect(file: UploadFile, user: Importer):
    data = await file.read(5_000_001)
    rows, columns = parse_file(data, file.filename or "")
    return {
        "columns": columns,
        "preview": rows[:5],
        "rows": len(rows),
        "required": REQUIRED,
        "size": len(data),
    }


@app.post("/api/imports/validate")
async def validate(request: Request, db: DB, user: Importer):
    form = await request.form()
    file = form.get("file")
    if not file or not hasattr(file, "read"):
        raise HTTPException(422, "Selecciona un archivo.")
    data = await file.read(5_000_001)
    import json

    try:
        mapping = json.loads(str(form.get("mapping", "{}")))
        if not isinstance(mapping, dict) or not all(
            isinstance(k, str) and isinstance(v, str) for k, v in mapping.items()
        ):
            raise ValueError()
    except (ValueError, TypeError):
        raise HTTPException(422, "Mapeo inválido.") from None
    rows, columns = parse_file(data, file.filename or "")
    if not all(mapping.get(k, k) in columns for k in REQUIRED):
        raise HTTPException(422, "Faltan columnas obligatorias. Revisa el mapeo.")
    valid, issues = validate_rows(rows, mapping, db)
    batch = ImportBatch(
        id=str(uuid.uuid4()),
        filename=(file.filename or "archivo")[:200],
        user_id=user.id,
        rows=valid,
        issues=issues,
    )
    db.add(batch)
    audit(db, user, "import.validate", batch.id)
    db.commit()
    return {"id": batch.id, "valid": len(valid), "rejected": len(issues), "issues": issues[:100]}


@app.post("/api/imports/{batch_id}/confirm")
def confirm(batch_id: str, db: DB, user: Importer):
    batch = db.scalar(select(ImportBatch).where(ImportBatch.id == batch_id).with_for_update())
    if not batch:
        raise HTTPException(404, "Importación no encontrada.")
    if batch.user_id != user.id and user.role != "Administrador":
        raise HTTPException(403, "Esta importación pertenece a otro usuario.")
    if batch.status == "Confirmado":
        return {"inserted": batch.inserted, "idempotent": True}
    valid, issues = validate_rows(batch.rows, {}, db)
    if issues:
        raise HTTPException(
            409, "Los datos han cambiado desde la validación. Vuelve a validar el archivo."
        )
    for row in valid:
        db.add(
            Snapshot(
                project_id=row["project_id"],
                date=row["date"],
                **{k: Decimal(row[k]) for k in ("bac", "pv", "ev", "ac")},
                source=f"Importación {batch.id}",
            )
        )
    batch.status, batch.inserted = "Confirmado", len(valid)
    audit(db, user, "import.confirm", batch.id)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Importación concurrente. Vuelve a validar.") from None
    return {"inserted": len(valid), "idempotent": False}


@app.get("/api/reports/{format}")
def report(format: str, db: DB, user: Exporter, selected: dict = Depends(filters)):
    data = dashboard(db, **selected)
    formats = {
        "pdf": (pdf_report, "application/pdf"),
        "xlsx": (xlsx_report, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
        "csv": (csv_report, "text/csv; charset=utf-8"),
    }
    if format not in formats:
        raise HTTPException(404, "Formato no disponible.")
    renderer, mime = formats[format]
    audit(db, user, "report.export", format)
    db.commit()
    return Response(
        renderer(data),
        media_type=mime,
        headers={
            "Content-Disposition": f'attachment; filename="delivery-intelligence.{format}"',
            "Cache-Control": "no-store",
        },
    )


@app.get("/api/system")
def system(db: DB, user: Reader):
    return {
        "version": "0.1.0",
        "database": "PostgreSQL" if db.bind.dialect.name == "postgresql" else "SQLite (pruebas)",
        "projects": db.scalar(select(func.count(Project.id))),
        "snapshots": db.scalar(select(func.count(Snapshot.id))),
        "activities": db.scalar(select(func.count(Activity.id))),
        "demo": True,
        "calculation": "evm-1",
    }


@app.get("/api/admin/users")
def users(db: DB, user: Admin):
    return [public_user(u) for u in db.scalars(select(User)).all()]


class NewUser(BaseModel):
    email: str = Field(min_length=5, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    name: str = Field(min_length=2, max_length=100)
    role: str
    password: str = Field(min_length=14, max_length=128)


@app.post("/api/admin/users")
def create_user(body: NewUser, db: DB, user: Admin):
    if body.role not in PERMISSIONS:
        raise HTTPException(422, "Rol inválido.")
    if db.scalar(select(User).where(User.email == body.email.lower())):
        raise HTTPException(409, "Ese correo ya existe.")
    new = User(
        email=body.email.lower(),
        name=body.name,
        role=body.role,
        password_hash=hasher.hash(body.password),
    )
    db.add(new)
    audit(db, user, "user.create", body.email)
    db.commit()
    return public_user(new)


@app.get("/api/audit")
def audit_events(db: DB, user: Admin):
    return [
        {"id": a.id, "action": a.action, "detail": a.detail, "created": a.created}
        for a in db.scalars(select(Audit).order_by(Audit.id.desc()).limit(100)).all()
    ]


@app.get("/api/integrations")
def integrations(db: DB, user: Reader):
    return {
        "github": {
            "configured": bool(os.environ.get("GITHUB_TOKEN")),
            "repository": os.environ.get("GITHUB_REPOSITORY", ""),
            "issues": db.scalar(select(func.count(ExternalIssue.id))),
            "last_sync": db.scalar(select(func.max(ExternalIssue.synced_at))),
        },
        "scheduled_reports": False,
    }


@app.post("/api/integrations/github/sync")
def github_sync(db: DB, user: Admin):
    token, repo = os.environ.get("GITHUB_TOKEN"), os.environ.get("GITHUB_REPOSITORY", "")
    if not token or not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repo):
        raise HTTPException(409, "Configura GITHUB_TOKEN y GITHUB_REPOSITORY en el servidor.")
    items = []
    try:
        with httpx.Client(
            timeout=20,
            headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"},
        ) as client:
            for page in range(1, 21):
                result = client.get(
                    f"https://api.github.com/repos/{repo}/issues",
                    params={"state": "all", "per_page": 100, "page": page},
                )
                if result.status_code in (403, 429):
                    raise HTTPException(
                        429, "GitHub ha limitado las solicitudes. Reintenta más tarde."
                    )
                if result.status_code != 200:
                    raise HTTPException(502, "GitHub no permite consultar este repositorio.")
                payload = result.json()
                items.extend(x for x in payload if "pull_request" not in x)
                if len(payload) < 100:
                    break
            else:
                raise HTTPException(
                    413,
                    "El repositorio supera el límite local de 2.000 registros; no se guarda una sincronización parcial.",
                )
    except httpx.HTTPError:
        raise HTTPException(502, "No se puede conectar con GitHub.") from None
    for item in items:
        issue = db.get(ExternalIssue, item["id"])
        if not issue:
            issue = ExternalIssue(
                id=item["id"],
                repository=repo,
                number=item["number"],
                title=item["title"],
                state=item["state"],
                url=item["html_url"],
            )
            db.add(issue)
        else:
            issue.title, issue.state, issue.synced_at = item["title"], item["state"], now()
    audit(db, user, "github.sync", repo)
    db.commit()
    return {"synced": len(items)}


@app.get("/api/datasets/star-schema")
def dataset(db: DB, user: Exporter, selected: dict = Depends(filters)):
    from .dimensional import dimensional_export

    audit(db, user, "dataset.export", "star-schema")
    db.commit()
    return Response(
        dimensional_export(db, selected),
        media_type="application/zip",
        headers={
            "Content-Disposition": 'attachment; filename="delivery-star-schema.zip"',
            "Cache-Control": "no-store",
        },
    )
