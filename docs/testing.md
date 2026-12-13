# Pruebas y verificación

> Revisión posterior del 13/12/2026: consulta [la revisión definitiva previa a publicación](release-review.md). Los resultados siguientes corresponden a la validación histórica del 11/12/2026. Las pruebas actuales no generan capturas por defecto y se han ejecutado en una instalación aislada.

Validación local del 11/12/2026, sobre el rediseño DI y la aplicación existente. No se ha ejecutado CI en GitHub ni se ha publicado el repositorio. El detalle del alcance está en [redesign-validation.md](redesign-validation.md).

| Comprobación | Resultado |
|---|---|
| Ruff: análisis y formato | Correctos |
| Backend con SQLite aislado | 44 pruebas aprobadas |
| Backend con PostgreSQL `delivery_test` aislado | 44 pruebas aprobadas |
| ESLint | Correcto |
| TypeScript estricto | Correcto |
| Vitest | 3 pruebas aprobadas |
| Compilación de producción local y Docker | Correcta |
| Playwright | 22 pruebas aprobadas |
| Auditoría npm, incluidas dependencias de desarrollo | Sin vulnerabilidades conocidas |
| Auditoría del lock de Python, 46 paquetes | Sin vulnerabilidades conocidas |
| Migraciones de la instalación principal | 003, al día |

## Cobertura del backend

Se verifican fórmulas EVM, denominadores cero, ratios sobre sumas, filtros, moneda, precedencia temporal, calidad de registros y lotes, autenticación, permisos, CSRF, perfil, preferencias, contraseña, fotografías, limitación de intentos, administración, fuentes y alertas personales. Se cubren importación CSV/XLSX, vista previa, mapeo, duplicados, confirmación idempotente, límites de procesamiento, XML no seguro, seis tipos de informes, coherencia entre previsualización y Excel, formatos y exportación dimensional.

La prueba de regresión de historia contrasta los doce puntos con sus consultas individuales al corte y con los incrementos entre periodos. Evita alterar la historia persistida para mejorar la forma de un gráfico. Una segunda prueba exige tanto token como repositorio para mostrar GitHub configurado.

SQLite se crea en memoria. PostgreSQL utiliza exclusivamente la base aislada `delivery_test`; el fixture impide usar otro nombre. La instalación principal, su volumen y los datos analíticos se conservan. No se cambia ni se reinicializa la base `delivery`.

## Navegador, accesibilidad y diseño responsive

Las 22 pruebas recorren login, filtros, búsqueda global, ficha de proyecto, tabla analítica, columnas, desplazamiento, fuentes, calidad, informes, vistas guardadas, navegación móvil, rutas, teclado, retroceso del navegador y contracción persistente. Se comprueba el selector de programa frente a la respuesta real del servidor y el acceso a exportación desde la cabecera. La tipografía se verifica a partir de las fuentes realmente cargadas y los estilos calculados. Las variantes SVG se descargan desde la aplicación.

La matriz recorre 16 rutas en ambos temas a **1920×1200, 1440×900, 1280×800, 1024×800, 768×1024 y 390×844**, 192 combinaciones. Se comprueban desbordamiento de página, cargas pendientes, errores de ejecución y consola, y respuestas de red HTTP de error. Las tablas amplias se desplazan dentro de su región.

Se ejecuta axe con reglas WCAG 2 A/AA, 2.1 AA y 2.2 AA sobre todas las rutas a 1440 y 390 px en los dos temas. Las incidencias detectadas en la primera pasada, nombre accesible del buscador móvil y contraste de un botón oscuro, se corrigieron y se repitieron las verificaciones sin reducir las reglas.

El reflujo equivalente al 200 % se prueba a 720×450 CSS px con factor de dispositivo 2, en ambos temas y las 16 rutas. Es una emulación de espacio y escala efectiva; no acredita el zoom nativo manual de Chrome. Se ha ejercitado navegación por teclado, pero no una sesión con lector de pantalla ni todas las tecnologías de asistencia. No se declara una certificación WCAG completa.

## Evidencia visual y exportaciones

Las capturas definitivas de `docs/screenshots/vision-general-*.png` corresponden al viewport visible de Chromium real: escritorio **1920×1200** y móvil **390×844**, en claro y oscuro. No son capturas de página completa ni imágenes conceptuales. Las capturas del resto de rutas se conservan en `docs/screenshots`, y la matriz y trazas en `.local/qa`, excluida de Git.

Se revisan visualmente escritorio, móvil, navegación y módulos frente a las referencias. Los PDF ejecutivo, financiero y de calidad se regeneran mediante la API con el nuevo maestro DI, se renderizan y se inspeccionan. Se comprueban las descargas PDF/XLSX/CSV y ZIP dimensional; la suite del backend contrasta la representación de datos de los informes.

Las pruebas de interfaz crean registros de validación de archivos sin confirmarlos y entradas de historial de informes. No insertan ni sobrescriben snapshots en la base principal. La confirmación e idempotencia se prueban en bases aisladas.

## Reproducir

```sh
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run test -- --exclude 'tests/**'
npm --prefix frontend run build
npm --prefix frontend run test:e2e
docker compose run --rm --no-deps api sh -c 'ruff check app tests && ruff format --check app tests alembic && pytest -q'
```

Para PostgreSQL, solo cuando exista la base aislada `delivery_test`:

```sh
docker compose run --rm --no-deps api sh -c 'TEST_DATABASE_URL="${DATABASE_URL%/delivery}/delivery_test" pytest -q'
```

La auditoría Python consulta el lock completo y fijado, con `pip-audit -r backend/requirements.lock --no-deps --disable-pip`. No instala el proyecto ni resuelve versiones distintas de las fijadas. La auditoría refleja el catálogo consultado; no equivale a pentest ni garantiza ausencia de vulnerabilidades.

## Avisos y límites

La compilación avisa sobre anotaciones de Zod eliminadas por Rollup y un paquete de gráficos de unos 511 kB minificado (144 kB comprimido). Pytest avisa de deprecaciones de FastAPI/Starlette en herramientas de pruebas y telemetría. Las comprobaciones finalizan correctamente; no se han ocultado los avisos ni forzado actualizaciones.

No se han realizado pruebas de carga, pentest externo, Excel nativo, Power BI Desktop, restauración en otra máquina ni operación distribuida. Los logs detallados de esta revisión se conservan en `.local/qa/redesign/`. No se han publicado secretos, datos privados, dumps ni trazas.
