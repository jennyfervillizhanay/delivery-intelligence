"""Reset an existing account interactively from the server console."""

from getpass import getpass
from sqlalchemy import select, delete
from .db import SessionLocal
from .models import User, Session, Audit
from .security import hasher

email = input("Correo del usuario: ").strip().lower()
password = getpass("Nueva contraseña (mínimo 14 caracteres): ")
confirmation = getpass("Repite la contraseña: ")
if password != confirmation or len(password) < 14 or len(password) > 128:
    raise SystemExit("Las contraseñas no coinciden o la longitud no es válida.")
with SessionLocal() as db:
    user = db.scalar(select(User).where(User.email == email))
    if not user:
        raise SystemExit("No existe ese usuario.")
    user.password_hash = hasher.hash(password)
    db.execute(delete(Session).where(Session.user_id == user.id))
    db.add(
        Audit(
            user_id=user.id, action="password.reset.console", detail="Todas las sesiones revocadas"
        )
    )
    db.commit()
print("Contraseña restablecida. Inicia sesión con la nueva contraseña.")
