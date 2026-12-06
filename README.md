# Delivery Intelligence

Plataforma local de Business Intelligence y PMO Analytics para comparar rendimiento financiero, entregas y calidad de datos de proyectos tecnológicos.

Delivery Intelligence es independiente de ProjectOps. Analiza datos y explica indicadores; la planificación operativa de tareas y recursos pertenece a ProjectOps.

## Ejecutar

Requisitos: Docker Compose y, para desarrollo y pruebas del frontend, Node.js 24.

```sh
python3 scripts/setup.py
docker compose up -d --build --wait
```

Aplicación: http://localhost:5192. API y OpenAPI: http://localhost:8092/api/docs.

Usuario inicial: `admin@delivery.local`. La instalación genera una contraseña aleatoria y la muestra una sola vez. También se conserva en el campo `BOOTSTRAP_PASSWORD` del archivo privado `.env`. No hay una contraseña administrativa predeterminada en el código. Cámbiala desde Mi perfil. Para recuperar acceso: `docker compose exec api python -m app.reset_access`.

En una instalación ya preparada, conserva `.env` y ejecuta únicamente Docker Compose. Las migraciones se aplican al arrancar. La semilla se carga solo cuando no existen proyectos. El volumen `delivery-data` conserva los datos entre reinicios.

## Recorrido

1. Vista ejecutiva: CPI, SPI, OTD, CV/EV, curvas EVM, estados, presupuesto y alertas.
2. Portafolio: tabla ordenable, buscador, columnas configurables, paginación y fichas individuales.
3. Análisis financiero y operativo: estimaciones, entregas, tiempos medianos y distribuciones.
4. Indicadores: fórmulas, interpretación, fecha y consulta por proyecto.
5. Importaciones: CSV/XLSX, vista previa, mapeo, validación y confirmación idempotente.
6. Fuentes y calidad: registro configurable, trazabilidad, actualidad y ámbitos separados para importaciones, registros analíticos y fallos de procesamiento.
7. Informes: seis tipos, selección de indicadores, previsualización, historial personal y formatos PDF, XLSX, CSV y paquete dimensional ZIP.
8. Perfil y Configuración: datos persistentes, fotografía validada, contraseña, temas, navegación, usuarios y umbrales personales.

Los filtros se aplican en el servidor. Las vistas guardadas y la apariencia se persisten en el perfil. El tema se modifica exclusivamente en Configuración.

## Datos de demostración

Semilla numérica reproducible 42: **12 proyectos, 5 departamentos, 144 snapshots de 12 periodos y 288 entregables**. Moneda EUR. El escenario cubre proyectos en curso, planificados, cerrados, con desviación y en riesgo. Los datos no representan resultados de una empresa real. El corte del 28/12/2026 pertenece al escenario simulado; si es posterior a la fecha actual se indica expresamente. La línea base lineal produce un 78 % planificado en varios proyectos, sin alterar los resultados para crear variedad visual. El perfil inicial Alex Rivera es ficticio; los perfiles personalizados existentes se conservan. Las marcas de instalación e importación reflejan el momento real de carga.

`examples/import-snapshots.csv` incluye dos filas válidas, un duplicado y un proyecto inexistente. Al confirmarlo por primera vez se insertan dos snapshots. Si se vuelve a cargar, las claves ya presentes se rechazan. No se sobrescriben registros.

## Stack y organización

- React 19, TypeScript, Vite 7, Tailwind CSS 4, React Router, TanStack Query/Table, Recharts, Lucide y Zod.
- Python 3.12, FastAPI, Pydantic, SQLAlchemy, Alembic y PostgreSQL 17.
- Pandas y OpenPyXL para importación, ReportLab para PDF y OpenPyXL para libros Excel.
- Docker Compose, Nginx sin privilegios, Pytest, Vitest, Playwright, axe y GitHub Actions.

`backend/app` separa persistencia, seguridad, cálculo, ETL, reporting y exportación dimensional. `frontend/src/pages` contiene las rutas funcionales y `components` los elementos compartidos. Los servicios se comunican mediante `/api`; no se calculan indicadores críticos en el frontend.

## Verificación

```sh
npm ci --prefix frontend
cd frontend && npx playwright install chromium
cd ..
./scripts/check.sh
```

La aplicación debe estar en marcha para las pruebas de navegador. Las pruebas unitarias del backend usan SQLite aislado por defecto. Para probar PostgreSQL, crea **exclusivamente** una base de pruebas `delivery_test` y usa `TEST_DATABASE_URL` como se describe en [testing.md](docs/testing.md). Nunca se ejecutan pruebas destructivas contra la base `delivery`.

La CI está configurada; su ejecución en GitHub queda pendiente de publicar el repositorio. Los resultados locales y sus límites se describen en [testing.md](docs/testing.md).

## Capturas reales

![Vista ejecutiva clara](docs/screenshots/vista-ejecutiva-light.png)

![Vista ejecutiva oscura](docs/screenshots/vista-ejecutiva-dark.png)

## Informes de ejemplo

Ejemplos generados por el mismo motor y datos persistidos de la aplicación:

- Ejecutivo: [PDF](examples/portfolio-demo.pdf) y [Excel](examples/portfolio-demo.xlsx).
- Financiero: [PDF](examples/financial-demo.pdf) y [Excel](examples/financial-demo.xlsx).
- Calidad: [PDF](examples/quality-demo.pdf) y [Excel](examples/quality-demo.xlsx).
- [Modelo dimensional ZIP](examples/power-bi-dataset.zip), con dimensiones, hechos y relaciones documentadas.

## Documentación

[Arquitectura](docs/architecture.md) · [Modelo de datos](docs/data-model.md) · [Modelo dimensional](docs/dimensional-model.md) · [Indicadores](docs/metrics.md) · [ETL](docs/etl.md) · [Power BI y DAX](docs/power-bi.md) · [Diseño](docs/design-system.md) · [Seguridad](docs/security.md) · [Reporting](docs/reporting.md) · [Pruebas](docs/testing.md) · [Despliegue](docs/deployment.md) · [Alcance pendiente](docs/roadmap.md).

## Autoría y recursos

Dirección del proyecto e identidad Editorial aportadas por Jennyfer Villizhañay. Implementación realizada con asistencia de OpenAI Codex. Las capturas muestran la aplicación ejecutada, no las maquetas de referencia. El isotipo SVG se trazó a partir de la referencia aprobada, conservada en `frontend/public/brand/editorial-reference.webp`, y requiere aprobación visual de la propietaria de la identidad.

Las bibliotecas conservan sus licencias originales. IBM Plex utiliza SIL Open Font License y Manrope SIL Open Font License. Lucide utiliza ISC. No se ha asignado una licencia de distribución al código propio sin decisión de su titular.

Estado: versión local funcional 0.2.0, sin publicación en GitHub ni servicio comercial desplegado. Consulta las limitaciones antes de evaluar el cumplimiento de la especificación completa.
