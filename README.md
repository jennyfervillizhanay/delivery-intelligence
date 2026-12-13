<p align="center">
  <img src="frontend/public/brand/app-icon.svg" width="72" alt="Delivery Intelligence">
</p>

<h1 align="center">Delivery Intelligence</h1>

<p align="center">
  Inteligencia de negocio y análisis del rendimiento de proyectos IT
</p>

<p align="center">
  <a href="https://github.com/jennyfervillizhanay/delivery-intelligence/actions/workflows/ci.yml">
    <img src="https://github.com/jennyfervillizhanay/delivery-intelligence/actions/workflows/ci.yml/badge.svg" alt="Integración continua">
  </a>
  <img src="https://img.shields.io/badge/version-0.2.0-1768D9" alt="Versión">
  <img src="https://img.shields.io/badge/React-TypeScript-3178C6" alt="Frontend">
  <img src="https://img.shields.io/badge/Python-FastAPI-009688" alt="Backend">
  <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1" alt="PostgreSQL">
</p>

![Visión general](docs/screenshots/vision-general-light.png)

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

1. Visión general: CPI, SPI, OTD, CV/EV, curvas EVM, estados, presupuesto y alertas.
2. Portafolio: tabla ordenable, buscador, columnas configurables, paginación y fichas individuales.
3. Análisis financiero y operativo: estimaciones, entregas, tiempos medianos y distribuciones.
4. Indicadores: fórmulas, interpretación, fecha y consulta por proyecto.
5. Importaciones: CSV/XLSX, vista previa, mapeo, validación y confirmación idempotente.
6. Fuentes y calidad: registro configurable, trazabilidad, actualidad y ámbitos separados para importaciones, registros analíticos y fallos de procesamiento.
7. Informes: seis tipos, selección de indicadores, previsualización, historial personal y formatos PDF, XLSX, CSV y paquete dimensional ZIP.
8. Perfil y Configuración: datos persistentes, fotografía validada, contraseña, temas, navegación, usuarios y umbrales personales.

Los filtros se aplican en el servidor. Las vistas guardadas y la apariencia se persisten en el perfil. El tema se modifica exclusivamente en Configuración.

## Datos de demostración

Semilla numérica reproducible 42: **12 proyectos, 5 departamentos, 144 snapshots de 12 periodos y 288 entregables**. Moneda EUR. El escenario cubre proyectos en curso, planificados, cerrados, con desviación y en riesgo. Los datos no representan resultados de una empresa real. El corte del 28/12/2026 pertenece al escenario simulado; si es posterior a la fecha actual se indica expresamente. La línea base lineal produce un 78 % planificado en varios proyectos, sin alterar los resultados para crear variedad visual. El perfil del administrador se conserva según la instalación; las demostraciones públicas deben utilizar un perfil ficticio. Las marcas de instalación e importación reflejan el momento real de carga.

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

### Resultados locales verificados

| Comprobación | Resultado |
| --- | ---: |
| Backend — Pytest | 68 pruebas aprobadas |
| Frontend — Vitest | 5 pruebas aprobadas |
| Navegador — Playwright | 27 pruebas aprobadas |
| Total | 100 pruebas aprobadas |
| Auditoría npm | 0 vulnerabilidades conocidas |
| Compilación Docker | Correcta |
| ESLint, TypeScript y Ruff | Correctos |

Las pruebas de navegador de la revisión final se ejecutaron contra una instalación QA independiente.

La integración continua está configurada mediante GitHub Actions. El indicador de la cabecera refleja su estado remoto. Los resultados locales y sus límites se describen en [testing.md](docs/testing.md).

## Galería visual

![Visión general en tema oscuro](docs/screenshots/vision-general-dark.png)

| Análisis financiero | Portafolio |
| --- | --- |
| ![Análisis financiero](docs/screenshots/analisis-financiero-light.png) | ![Portafolio](docs/screenshots/portafolio-light.png) |

**[Consultar la galería completa](docs/gallery.md)** — 38 capturas reales en temas claro y oscuro, incluyendo vistas móviles.

## Informes de ejemplo

Ejemplos generados por el mismo motor y datos persistidos de la aplicación:

- Ejecutivo: [PDF](examples/portfolio-demo.pdf) y [Excel](examples/portfolio-demo.xlsx) · [CSV](examples/portfolio-demo.csv).
- Financiero: [PDF](examples/financial-demo.pdf) y [Excel](examples/financial-demo.xlsx) · [CSV](examples/financial-demo.csv).
- Calidad: [PDF](examples/quality-demo.pdf) y [Excel](examples/quality-demo.xlsx) · [CSV](examples/quality-demo.csv).
- [Modelo dimensional ZIP](examples/power-bi-dataset.zip), con dimensiones, hechos y relaciones documentadas.

## Documentación

[Arquitectura](docs/architecture.md) · [Modelo de datos](docs/data-model.md) · [Modelo dimensional](docs/dimensional-model.md) · [Indicadores](docs/metrics.md) · [ETL](docs/etl.md) · [Power BI y DAX](docs/power-bi.md) · [Diseño](docs/design-system.md) · [Seguridad](docs/security.md) · [Reporting](docs/reporting.md) · [Pruebas](docs/testing.md) · [Despliegue](docs/deployment.md) · [Alcance pendiente](docs/roadmap.md).

## Autoría y recursos

Dirección del proyecto e identidad DI aportadas por Jennyfer Villizhañay. Implementación realizada con asistencia de OpenAI Codex. Las capturas muestran la aplicación ejecutada. El isotipo DI se reconstruyó en SVG a partir de la imagen del encargo, con maestro compartido por interfaz e informes. Consulta [el sistema visual](docs/design-system.md) y [el informe de rediseño](docs/redesign-validation.md).

Las bibliotecas conservan sus licencias originales. IBM Plex Sans utiliza SIL Open Font License. Lucide utiliza ISC. No se ha asignado una licencia de distribución al código propio sin decisión de su titular.

Estado: versión funcional 0.2.0 para ejecución local. Sin servicio comercial desplegado. Consulta las limitaciones antes de evaluar el cumplimiento de la especificación completa.
