# Pruebas y verificación

Validación local del 06/12/2026, versión 0.2.0. La CI está configurada y no se ha ejecutado en GitHub: el repositorio sigue sin publicar.

Resultados: **42 pruebas Pytest en SQLite y 42 en PostgreSQL aislado; 3 pruebas Vitest; Ruff, ESLint, TypeScript y compilación correctos**. La suite de navegador contiene **21 pruebas Playwright** sobre la imagen de producción con Nginx. Comprueba rutas, controles, ambos temas, seis resoluciones y reflujo equivalente a ampliación del 200 %. La última pasada completa aprobó las 21 pruebas sobre la versión compilada; las capturas y ejemplos acompañan la entrega.

## Backend

Las pruebas cubren fórmulas EVM y estimaciones conocidas, denominadores cero, ratios sobre sumas, moneda, filtros principales/secundarios y precedencia temporal. La curva periódica consulta el corte anterior aunque esté fuera del rango visible; sin referencia anterior no inventa incrementos. Se comprueba la separación entre importaciones rechazadas y los 432 registros analíticos de la semilla.

También cubren autenticación, permisos, CSRF, perfil, preferencias, contraseña, fotografías, limitación de intentos, administración, archivos CSV/XLSX, mapeo, duplicados, confirmación idempotente, XML no seguro, límite previo al procesamiento y flujo sin Content-Length, historial de fallos, fuentes persistentes, alertas personales, seis tipos de informes, formatos y modelo dimensional.

SQLite se crea en memoria para cada prueba. Para PostgreSQL se exige una base aislada cuyo nombre sea `delivery_test`; el fixture elimina y recrea únicamente sus tablas.

```sh
docker compose exec db createdb -U delivery delivery_test
docker compose run --rm --no-deps api sh -c 'TEST_DATABASE_URL="${DATABASE_URL%/delivery}/delivery_test" pytest -q'
```

No uses la base de producción como `TEST_DATABASE_URL`. El nombre se comprueba antes de operar. Alembic se aplica al arrancar: `docker compose exec api alembic current`. Se ha verificado el paso de 001 a 003 sobre la instalación PostgreSQL existente, con copia previa y conservación de 12 proyectos, 144 snapshots y 288 entregables. También se ha probado la migración desde cero en SQLite.

## Frontend y accesibilidad

Vitest comprueba presentación regional, fechas y distinción entre cero y dato ausente. TypeScript estricto y ESLint validan código. Playwright cubre login, filtros, búsqueda global, ficha, tabla, desplazamiento y drawers, fuentes, calidad, informes, vistas guardadas, configuración y navegación móvil. Se comprueban las fuentes realmente cargadas y los estilos calculados de Manrope e IBM Plex Sans, además de importes del drawer frente a la API.

La matriz recorre 16 rutas, incluida una ficha individual, en ambos temas a **1920×1080, 1440×900, 1280×800, 1024×800, 768×1024 y 390×844**, al 100 %. Son 192 combinaciones. Se comprueba ausencia de desbordamiento global, cargas pendientes y errores de ejecución y se toman capturas de la aplicación real. Las tablas amplias se desplazan dentro de su región. Se evalúan reglas axe WCAG 2 A/AA, 2.1 AA y 2.2 AA en todas esas rutas a 1440 y 390 px, en ambos temas.

El reflujo equivalente al 200 % se prueba a 720×450 CSS px con factor de dispositivo 2 para una pantalla de 1440×900, en ambas apariencias y las 16 rutas. Es una emulación de espacio y escala efectiva; no acredita el zoom nativo manual de Chrome. Las capturas representativas se guardan en `docs/screenshots`; las variantes, renderizados, hojas de contacto y trazas temporales permanecen en `.local/qa` o `test-results`, excluidos de Git.

La inspección de capturas es una comprobación distinta de compilar o ejecutar axe. No se declara conformidad WCAG completa: no se dispone de una sesión accesible de lector de pantalla ni se ha probado cada combinación de tecnología de asistencia. La captura nativa de Chrome no estuvo disponible por un error de ScreenCaptureKit; se ha usado Chromium real mediante Playwright.

## Consistencia de informes y dependencias

Se contrastaron API, previsualización, CSV, PDF y XLSX en tres selecciones: portafolio, un proyecto y periodo con departamento, fuente y límite de CPI. Coincidieron 129 valores monetarios. Los tests comprueban también todas las columnas del informe financiero entre previsualización y Excel. Las páginas PDF y las hojas Excel se renderizan; se revisan tipos, fórmulas, fechas, gráficos y formatos. No se acredita Excel nativo ni Power BI Desktop.

`npm audit --omit=dev` y `pip-audit` sobre el lock de Python no detectaron vulnerabilidades conocidas en los paquetes examinados el 06/12/2026. Esto refleja el catálogo consultado; no equivale a pentest ni garantiza ausencia de vulnerabilidades. Persisten advertencias de deprecación de herramientas de pruebas/telemetría y anotaciones de Zod eliminadas por Rollup; no impiden la compilación.

No se han realizado pruebas de carga, pentest externo, restauración en otra máquina ni operación distribuida. La copia previa se conserva privada y no se ha publicado ningún secreto, dump ni traza.
