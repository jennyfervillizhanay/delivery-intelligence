# Modelo relacional

```mermaid
erDiagram
 USERS ||--o{ SESSIONS : inicia
 USERS ||--o{ IMPORTS : valida
 USERS ||--o{ AUDIT_EVENTS : origina
 USERS ||--o{ ALERT_ACKNOWLEDGEMENTS : reconoce
 PROJECTS ||--o{ SNAPSHOTS : mide
 PROJECTS ||--o{ ACTIVITIES : entrega
```

| Entidad | Clave y contenido |
|---|---|
| users | ID; correo único; hash Argon2id; nombre, apellidos, nombre visible, rol, perfil y preferencias JSON |
| sessions | SHA-256 del token aleatorio; FK usuario; caducidad; token CSRF |
| projects | ID estable; nombre único; departamento, programa, responsable, estado y moneda |
| snapshots | ID; FK proyecto; clave única proyecto/fecha; BAC, PV, EV, AC; origen, importación y versión de cálculo |
| activities | ID; FK proyecto; creación, inicio, vencimiento, finalización e indicador de hito |
| imports | UUID; FK usuario; archivo, filas válidas, incidencias, estado e insertados |
| audit_events | ID; FK usuario; acción, detalle acotado y fecha UTC |
| alert_acknowledgements | PK compuesta alerta/usuario; clave estable proyecto/indicador/corte y fecha |
| source_configs | ID de origen; nombre, tipo, incorporación y SLA de actualidad |
| report_runs | UUID; FK usuario; tipo, formato, filtros, tamaño y fecha de generación correcta |
| external_issues | ID global GitHub; repositorio, número, título, estado, URL y sincronización |

Los snapshots son hechos acumulados: no deben sumarse entre fechas. Las actividades son registros de entrega. Las fechas analíticas se conservan como ISO YYYY-MM-DD validadas por el importador; las fechas de auditoría usan ISO UTC. Las marcas de importación y de evento tienen significado distinto.

La migración Alembic 001 declara explícitamente el esquema, claves foráneas, restricciones e índices. Las migraciones posteriores deben añadirse en nuevos archivos. No se usa `create_all` en el arranque productivo. `create_all` solo aparece en las bases aisladas de pruebas.

Departamentos y programas son atributos del proyecto en esta versión. Los costes y las líneas base se representan mediante snapshots financieros acumulados; no existe todavía un libro de transacciones ni un flujo de aprobación de líneas base. Consulta el alcance pendiente.

La migración 002 incorpora fuentes, ejecuciones de informes y nombres del perfil; únicamente sustituye el perfil inicial no personalizado de la demo por un nombre ficticio. La 003 hace personales los reconocimientos sin eliminarlos. Las migraciones se aplican sobre la instalación existente tras realizar una copia privada; no se recarga la semilla ni se modifican importes históricos.
