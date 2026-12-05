# Instalación y despliegue

La instalación verificada es local mediante Docker Compose. El nombre del proyecto es `delivery-intelligence`, con red y volumen exclusivos. Los puertos 5192 y 8092 no coinciden con los servicios de ProjectOps.

```sh
python3 scripts/setup.py
docker compose up -d --build --wait
docker compose ps
```

La configuración privada vive en `.env`; `.env.example` no contiene secretos. Para GitHub añade `GITHUB_TOKEN` y `GITHUB_REPOSITORY=organizacion/repositorio` al entorno privado. Usa un token de lectura con acceso al repositorio necesario y recrea la API. No se obtienen credenciales de ProjectOps ni se conectan cuentas automáticamente.

Desarrollo del frontend: `npm ci --prefix frontend` y `npm run dev --prefix frontend`. Detén únicamente el servicio web de Delivery Intelligence si necesitas reutilizar su puerto para Vite; conserva la API y la base de este proyecto.

## Persistencia y mantenimiento

La API ejecuta `alembic upgrade head` antes de iniciar. El bootstrap no reinicializa usuarios ni proyectos existentes. No elimines el volumen para actualizar una versión.

Ejemplo de copia local, a un archivo privado fuera del repositorio:

```sh
docker compose exec -T db pg_dump -U delivery -Fc delivery > delivery-backup.dump
```

Para restaurar utiliza una base nueva y comprueba el contenido antes de reemplazar una instalación. La restauración y su política de retención requieren validación operativa antes de un despliegue real. Las copias pueden incluir datos personales y deben protegerse.

## Requisitos para un servicio externo

HTTPS y proxy correctamente configurado, `COOKIE_SECURE=true`, lista explícita de orígenes, gestor de secretos, copia y restauración probadas, registros centralizados, monitorización de errores y capacidad, actualizaciones de dependencias, límites distribuidos y política de acceso por organización. Verifica además protección de datos, recuperación de credenciales y operación continuada.

La configuración GitHub Actions ejecuta lint, pruebas, build y navegador. No incluye publicación automática. No existe repositorio remoto ni despliegue público creado por esta entrega. Se requiere autorización expresa para publicar.
