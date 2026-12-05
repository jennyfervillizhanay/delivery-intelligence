"""Generate private installation credentials without overwriting an installation."""
from pathlib import Path
import secrets

root = Path(__file__).resolve().parents[1]
env = root / '.env'
if env.exists():
    raise SystemExit('Ya existe .env. Se conserva la configuración actual.')
password = secrets.token_urlsafe(20)
env.write_text(f'DB_PASSWORD={secrets.token_urlsafe(32)}\nBOOTSTRAP_PASSWORD={password}\nCOOKIE_SECURE=false\n')
env.chmod(0o600)
print('Instalación preparada. Usuario: admin@delivery.local')
print('Contraseña inicial: ' + password)
print('La contraseña se conserva en .env, excluido de Git. Cámbiala en Mi perfil.')
