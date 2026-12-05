# Pruebas y verificación

Validación local del 5 de diciembre de 2026. Los resultados finales se informan en la entrega; la CI todavía no se ha ejecutado en GitHub.

Resultados locales comprobados: **27 pruebas Pytest en SQLite y 27 en PostgreSQL aislado, 3 pruebas Vitest, lint y compilación correctos**. **6 pruebas Playwright aprobadas contra la imagen compilada con Nginx**, incluidos ambos temas, cinco resoluciones, accesibilidad automática, vistas guardadas y navegación móvil. `npm audit` y `pip-audit` no detectaron vulnerabilidades conocidas en las dependencias examinadas.

## Backend

Pytest cubre valores EVM conocidos, estimaciones, denominadores cero, ratios agregados, moneda, filtros, fecha de corte, datos sintéticos, autenticación, permisos, CSRF, perfil, preferencias, contraseña, fotografías, limitación de intentos, creación de usuarios, CSV, XLSX, mapeo, duplicados, importación idempotente, fórmulas de exportación, modelo dimensional y rechazo de XML no seguro en archivos XLSX. GitHub se valida con un cliente simulado para excluir pull requests y evitar duplicar incidencias.

SQLite se crea en memoria para cada prueba. Para PostgreSQL se exige una base aislada cuyo nombre sea `delivery_test`; el fixture elimina y recrea únicamente sus tablas.

```sh
docker compose exec db createdb -U delivery delivery_test
docker compose run --rm --no-deps api sh -c 'TEST_DATABASE_URL="${DATABASE_URL%/delivery}/delivery_test" pytest -q'
```

No uses `DATABASE_URL` de producción como `TEST_DATABASE_URL`. El nombre se comprueba antes de operar. Alembic aplica la migración real al arrancar la API y su estado se consulta con `docker compose exec api alembic current`.

## Frontend

Vitest comprueba presentación regional, fechas y distinción entre cero y dato ausente. TypeScript estricto y ESLint validan código. Playwright prueba login, filtros, búsqueda global, ficha, tabla, rutas, modos claro/oscuro persistentes, validación de importación y descarga PDF.

Se capturan resoluciones 1920×1080, 1440×900, 1280×800, 768 y 390 px en ambos temas. Las capturas de escritorio se guardan en `docs/screenshots`; las variantes temporales y trazas se ignoran. Se comprueba ausencia de desbordamiento de la página y errores de ejecución. Las tablas pueden desplazarse horizontalmente dentro de sus contenedores.

axe evalúa el dashboard de ambos temas con reglas WCAG 2 A/AA y 2.1 AA. No se declara conformidad WCAG completa. La revisión visual de capturas es distinta de compilación o validación matemática.

## Dependencias y límites

`npm audit` y `pip-audit` revisan vulnerabilidades conocidas. Una auditoría limpia solo refleja el catálogo consultado. Hay advertencias de deprecación de dependencias de testing y telemetría que no son fallos funcionales. No se han realizado pruebas de carga, pentest externo, restauración en otra máquina ni verificación nativa de Excel.
