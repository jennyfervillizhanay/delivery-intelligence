import hashlib
import os
import secrets
import time
from collections import defaultdict, deque
from argon2 import PasswordHasher
from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session as DBSession
from .db import get_db
from .models import Session, User

hasher = PasswordHasher()
COOKIE = "delivery_session"
PERMISSIONS = {
    "Administrador": {"read", "import", "export", "admin"},
    "Responsable de PMO": {"read", "import", "export"},
    "Analista": {"read", "import", "export"},
    "Responsable financiero": {"read", "export"},
    "Usuario de consulta": {"read"},
}
# Bounded in-process limiter for single-worker local deployment.
attempts = defaultdict(deque)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def current_user(request: Request, db: DBSession = Depends(get_db)):
    token = request.cookies.get(COOKIE, "")
    session = db.get(Session, digest(token))
    if not session or session.expires <= time.time():
        raise HTTPException(401, "La sesión ha caducado. Inicia sesión.")
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        origin = request.headers.get("origin")
        allowed = os.environ.get(
            "ALLOWED_ORIGINS", "http://localhost:5192,http://127.0.0.1:5192"
        ).split(",")
        if origin and origin not in allowed:
            raise HTTPException(403, "Origen no autorizado.")
        if not secrets.compare_digest(request.headers.get("x-csrf-token", ""), session.csrf):
            raise HTTPException(403, "Token CSRF inválido.")
    user = db.get(User, session.user_id)
    if not user:
        raise HTTPException(401, "Usuario no disponible.")
    request.state.session = session
    return user


def require(permission):
    def guard(user: User = Depends(current_user)):
        if permission not in PERMISSIONS.get(user.role, set()):
            raise HTTPException(403, "Tu rol no permite esta acción.")
        return user

    return guard


def public_user(user):
    return {
        k: getattr(user, k)
        for k in (
            "id",
            "email",
            "name",
            "role",
            "department",
            "title",
            "preferences",
            "photo",
            "first_name",
            "last_name",
        )
    } | {"permissions": sorted(PERMISSIONS.get(user.role, set()))}
