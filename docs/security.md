# Seguridad

Sesiones aleatorias de 256 bits, almacenadas como hashes SHA-256. Cookie HttpOnly y SameSite=Strict, duración de ocho horas. CSRF por token de sesión en cabecera, y verificación de origen en escrituras y login. CORS permite únicamente los orígenes locales configurados. HTTPS requiere `COOKIE_SECURE=true` y orígenes de despliegue explícitos.

Las contraseñas usan Argon2id. El cambio de contraseña requiere la actual y revoca las demás sesiones. El restablecimiento por consola revoca todas las sesiones. Las credenciales de instalación se generan con `secrets`; `.env` tiene permisos 0600 y está ignorado por Git y Docker.

| Rol | Lectura | Importación | Exportación | Administración |
|---|---|---|---|---|
| Administrador | Sí | Sí | Sí | Sí |
| Responsable de PMO | Sí | Sí | Sí | No |
| Analista | Sí | Sí | Sí | No |
| Responsable financiero | Sí | No | Sí | No |
| Usuario de consulta | Sí | No | No | No |

Los permisos se aplican en el servidor. El perfil ignora campos de rol no autorizados. No hay restricción por proyecto/departamento: los roles de esta demostración tienen lectura de todo el portafolio. Las fotografías se decodifican, limitan y reescriben como JPEG sin metadatos; SVG no se acepta.

Un middleware limita el flujo real de solicitud antes del procesamiento multipart, incluso sin Content-Length; Nginx añade su límite exterior. Los endpoints de importación limitan tamaño, filas y tamaño descomprimido XLSX. DefusedXML bloquea entidades y construcciones XML no seguras en Excel; existe una prueba de rechazo de este contenido. SQLAlchemy parametriza consultas. React escapa texto. Las exportaciones protegen textos externos frente a inyección de fórmulas; los importes numéricos conservan su tipo.

GitHub utiliza token exclusivamente en servidor y acceso de lectura. El conector pagina, trata límites de solicitudes, excluye pull requests y persiste por ID estable. No se ha probado una cuenta GitHub real en esta instalación: las pruebas usan respuestas controladas.

Nginx añade CSP, X-Frame-Options, nosniff y Referrer-Policy. Web y API ejecutan procesos sin root. La base no publica puerto. El limitador de login permite ocho intentos por IP cada cinco minutos y vive en memoria: una instalación distribuida requiere un almacén compartido.

La auditoría registra accesos, cambios de perfil/contraseña, importaciones, exportaciones, usuarios y sincronizaciones. No registra contraseñas ni tokens. La revisión de dependencias con npm audit y pip-audit no equivale a una auditoría externa o una garantía de ausencia de vulnerabilidades.

Los reconocimientos de alertas tienen clave compuesta de alerta y usuario. La migración 003 conserva los reconocimientos existentes; su reversión automática se rechaza para evitar perder datos personales. El registro de generación de informes es personal y solo se crea después de generar correctamente el archivo. Las fuentes solo permiten cambios a administradores; disponer de una variable de configuración no se presenta como conexión GitHub validada.

Los fallos de análisis de archivos registran fecha, código HTTP, mensaje acotado y nombre saneado; no el binario ni credenciales. Las incidencias por fila se conservan en sus lotes. La copia previa a las migraciones permanece en `.local/backups`, excluida de Git. Antes de un despliegue empresarial faltan HTTPS, gestión externa de secretos, limitación distribuida, supervisión, política de conservación, copias cifradas y restauración probada, pruebas de carga y pentest.
