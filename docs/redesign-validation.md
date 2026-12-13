# Rediseño DI y validación local

Fecha de revisión: 11/12/2026. Aplicación local: http://localhost:5192. No se han creado commits, publicado cambios en GitHub ni desplegado servicios externos.

## Resultado implementado

Se ha trabajado sobre React/FastAPI/PostgreSQL existentes. Se conservan autenticación, permisos, datos persistidos, importaciones, informes, preferencias y rutas. Se guardó una copia privada del estado inicial de los archivos en `.local/backups/pre-redesign-20261211.tgz` antes de editar. La base principal y su volumen no se han borrado ni reinicializado.

El isotipo DI sustituye a los hexágonos anteriores. El SVG maestro conserva la D geométrica, i azul y espacio negativo; las variantes horizontales, aisladas, oscura y monocromática, favicon e icono se generan desde ese maestro. Login y navegación usan la variante correspondiente al tema. Los PDF dibujan el mismo trazado vectorial.

«Visión general» sustituye a «Vista ejecutiva». El dashboard duplicado se sustituye por una composición de 12 columnas, con jerarquía, densidad y paneles adaptados a las referencias de cada tema. Claro prioriza EVM e indicadores; oscuro prioriza evolución CPI/SPI y tabla de proyectos. Se aplica una sola familia principal a los módulos, IBM Plex Sans, con importes tabulares y formato es-ES. Se han añadido tokens azules, estados semánticos, sombras suaves y superficies diferenciadas.

La evolución EVM abre en modo acumulado y permite consultar incrementos mensuales y alternar sus series. Se ha retirado una modificación local que distribuía artificialmente la historia de la semilla. Cada punto vuelve a corresponder al corte persistido, con prueba de regresión para los doce periodos. Por eso las curvas y cifras no copian las de las maquetas: la semilla guardada tiene incrementos mensuales y ratios prácticamente constantes.

Los filtros conservan periodo, departamento, proyecto, estado, responsable, origen, moneda y umbrales; el programa/portafolio está accesible en el panel de filtros. Se conservan vistas guardadas. Los KPI monetarios redondean a euros completos para mantener la legibilidad; el resumen y los informes conservan los céntimos. La navegación mantiene rutas independientes, enlaces directos, retroceso, búsqueda por teclado y contracción persistente. El acceso a exportaciones e importaciones respeta los permisos.

Integraciones diferencia GitHub Issues de la importación Excel/CSV y la exportación PDF/XLSX/CSV/ZIP. GitHub necesita token y repositorio para considerarse configurado; la última carga es histórica, no una prueba de conectividad actual. No se anuncian conexiones a Jira o Power BI Service, archivos PBIX ni sincronización automática.

## Verificación

Los resultados finales y capturas se relacionan en `docs/testing.md`. La evidencia detallada de ejecución se conserva en `.local/qa/redesign/`, excluida de Git. Las capturas definitivas de `docs/screenshots/vision-general-*.png` corresponden al viewport de la aplicación real: 1920 × 1200 en escritorio y 390 × 844 en móvil.

Se revisaron las capturas frente a ambas referencias y se corrigieron altura de paneles, distribución oscura, leyendas, resumen de indicadores, nombre accesible del buscador móvil y contraste de botones. No se han sustituido capturas reales por imágenes conceptuales.

## Límites

La auditoría automática de accesibilidad y la navegación por teclado no acreditan una certificación WCAG completa. El reflujo al 200 % es una emulación de espacio y escala efectiva; no es zoom nativo manual ni una sesión con lector de pantalla. No se ha probado Power BI Desktop, Excel nativo, carga concurrente ni un despliegue externo.

La compilación emite avisos de anotaciones de Zod y tamaño del paquete de gráficos (aproximadamente 511 kB minificado, 144 kB comprimido). Pytest advierte de deprecaciones de las herramientas FastAPI/Starlette de pruebas y telemetría. No se han ocultado esos avisos ni actualizado dependencias de forma forzada.
