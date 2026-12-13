# Revisión definitiva previa a publicación

Fecha: **13/12/2026**. Alcance: Delivery Intelligence existente. Diseño aprobado conservado. **Sin commit, push ni publicación externa. Las capturas definitivas quedan pendientes de la aprobación de las correcciones.**

## Correcciones justificadas

1. **Aviso de demostración compacto y persistente.** Antes solo aparecía con cortes futuros; desaparecía al seleccionar datos históricos sintéticos. Ahora identifica la procedencia también en esos cortes, muestra la fecha actual por separado y avisa cuando el corte simulado es posterior a hoy. Conserva el estilo del aviso y reduce su relleno.
2. **Procedencia en selecciones mixtas.** Importar un corte financiero no convierte los históricos sintéticos ni los entregables de demostración en resultados empresariales observados. La API conserva esa identificación, separándola de la procedencia del corte financiero vigente (`reference_simulation`). Así, un corte importado puede identificarse como analítico mientras el aviso sigue indicando la presencia de históricos o entregables sintéticos. Los entregables actuales proceden de la semilla; no existe importación operativa.
3. **Filtro de fuente en el ZIP dimensional.** Se aplicaba a la selección de proyectos, pero podía dejar pasar cortes financieros de otras fuentes. Ahora también restringe las filas de `fact_performance.csv` por su procedencia. Una prueba importa y confirma un corte solo en una base aislada y comprueba la exclusión de los cortes de semilla.
4. **Procedencia en Excel ejecutivo.** El origen ya no afirma que hay datos sintéticos cuando la selección contiene únicamente registros importados sin entregables de demostración.
5. **Redondeo decimal de los PDF.** Los formatos binarios de Python podían mostrar 1,005 como 1,00, frente al 1,01 del navegador. Se aplica `Decimal(str(valor))` con `ROUND_HALF_UP` solo a la presentación. Los cálculos y valores de Excel mantienen su precisión; no se redondean los datos almacenados.
6. **Sesión caducada durante una descarga.** Una respuesta 401 al exportar activa ahora el mismo flujo de cierre de sesión que las consultas de la aplicación. Se comprueba en Vitest, en el navegador y mediante expiración real de una sesión de pruebas en el backend.
7. **Contraste de campos editables.** Sus bordes originales daban aproximadamente 1,29:1 en claro y 1,53:1 en oscuro. Se ajustan exclusivamente los bordes neutros de los campos a #7C8BA2 y #728197. Los azules de marca, logotipo, tipografía, fondos, superficies, navegación y distribución se mantienen. No se modifican los separadores decorativos.
8. **Capturas separadas de las pruebas.** La suite conserva sus comprobaciones, pero solo guarda capturas cuando se solicita expresamente `DELIVERY_CAPTURE_SCREENSHOTS=1`. En esta revisión no se ha activado. Se evita sobrescribir las capturas aprobadas al ejecutar QA.

## Archivos modificados en esta revisión

La lista compara los archivos con su estado al inicio de esta revisión, **no con HEAD**: el repositorio ya contenía cambios locales del rediseño que se han conservado.

| Archivo | Cambio |
|---|---|
| `backend/app/analytics.py` | Identificación de procedencia sintética del histórico y entregables. |
| `backend/app/dimensional.py` | Aplicación del filtro de fuente a los hechos financieros del ZIP. |
| `backend/app/formatting.py` — nuevo | Formateo decimal de presentación coherente. |
| `backend/app/reports.py` | Origen del Excel ejecutivo y redondeo del PDF ejecutivo. |
| `backend/app/report_builder.py` | Redondeo de los demás PDF, sin cambios de distribución. |
| `backend/tests/test_release_review.py` — nuevo | Oráculos independientes de cálculo, filtros, exportaciones, procedencia, sesión y límites de redondeo. |
| `frontend/src/App.tsx` | Aviso compacto y visible en cortes sintéticos históricos. |
| `frontend/src/types.ts` | Contrato explícito de procedencia del corte vigente. |
| `frontend/src/api.ts` | Tratamiento de la caducidad en descargas. |
| `frontend/src/api.test.ts` | Regresiones de sesión y redondeo. |
| `frontend/src/styles.css` | Compactación del aviso y contraste de bordes editables. |
| `frontend/tests/application.spec.ts` | Capturas opcionales y nuevas pruebas de sistema, navegación, procedencia, sesión y contraste calculado. |
| `docs/etl.md` | Alcance del filtro de fuente y procedencia operativa. |
| `docs/testing.md` | Enlace a esta revisión, diferenciando los resultados históricos. |
| `docs/release-review.md` — nuevo | Este informe. |

## Pruebas y resultados reales

| Comprobación | Resultado |
|---|---|
| Ruff: análisis y formato | Correctos. |
| Backend con SQLite aislado | **68 pruebas aprobadas**, 2 avisos de deprecación. |
| Vitest | **5 pruebas aprobadas**. |
| Playwright completo | **26 pruebas aprobadas** sobre compilación de producción con Nginx y API aislada. |
| Regresión adicional de contraste calculado | **1 prueba aprobada** tras reforzar la comprobación de luminancia. |
| TypeScript | Correcto. |
| ESLint | Correcto. |
| Producción: compilación local y Docker | Correcta. |
| Auditoría npm, incluidas dependencias de desarrollo | **0 vulnerabilidades conocidas**. |
| Auditoría del lock de Python: 46 paquetes | **0 vulnerabilidades conocidas**. |
| Descargas PDF/Excel contrastadas | **8 parejas**: ejecutivo y financiero en cuatro selecciones; fechas de corte y valores comprobados. |
| Comparaciones adicionales de celdas y números PDF | **104 comprobaciones** en los informes financieros descargados. |
| `git diff --check` | Correcto. |

No se ha utilizado `npm audit fix --force`, actualizado dependencias ni eliminado pruebas. La suite original se mantiene y se amplía. La primera pasada de navegador se interrumpió por un fallo del servidor temporal de QA al sustituir una compilación mientras se servía; se descartó esa ejecución incompleta y se repitió la suite completa con una imagen Nginx inmutable. El resultado informado es el de la ejecución completa posterior.

### Matemática, filtros y fechas

Se contrastan PV, EV y AC con sumas independientes de los últimos cortes guardados por proyecto; CPI = SUM(EV)/SUM(AC), SPI = SUM(EV)/SUM(PV), CV = EV − AC y SV = EV − PV. Los denominadores cero producen valores no disponibles, no ceros ficticios. Se verifican umbrales CPI inclusive, proyectos planificados, selecciones vacías, valores nulos y límites de redondeo positivos y negativos.

OTD usa entregas completadas dentro del periodo como denominador y las completadas en plazo como numerador. Una entrega finalizada exactamente en su fecha límite es puntual; las pendientes no entran en ese denominador. Se comprueban también fechas fuera del periodo y tiempos de ciclo ausentes.

Los filtros comprobados incluyen periodo, departamento, proyecto simple y múltiple, estado, programa, responsable, fuente, moneda y límites CPI. La fecha inicial delimita los flujos operativos y la ventana del gráfico; los valores financieros son acumulados al corte final. El origen financiero selecciona los cortes y los proyectos correspondientes; no atribuye la fuente de un archivo financiero a los entregables de esos proyectos.

Comprobación de solo lectura sobre los datos sintéticos existentes en PostgreSQL, para el periodo 01/01/2026–31/12/2026:

| Magnitud | Resultado |
|---|---:|
| PV | 1.948.640,00 € |
| EV | 1.880.190,00 € |
| AC | 1.859.207,11 € |
| CPI | 1,0112859346799723 |
| SPI | 0,9648729370227441 |
| CV | +20.982,89 € |
| SV | −68.450,00 € |
| Entregas puntuales / completadas | 144 / 200 |
| OTD | 72,0 % |

Los valores son del escenario de demostración; no son resultados observados de una empresa. Los PDF y Excel descargados se contrastan con sus consultas filtradas y fechas: proyecto individual, combinación de filtros, caso de redondeo 1,005 y selección vacía. Los archivos de comprobación se conservan únicamente en `.local/qa/release-20261213/`, sin sustituir los ejemplos de entrega.

### Navegación, temas y accesibilidad

La matriz recorre 16 rutas en claro y oscuro a 1920×1200, 1440×900, 1280×800, 1024×800, 768×1024 y 390×844: **192 combinaciones**. Se comprueban enlaces directos, selección activa, retroceso, teclado, búsqueda, diálogos, cargas pendientes, desbordamientos de página, errores de ejecución y consola, y respuestas HTTP de error. Las tablas amplias mantienen desplazamiento interno.

La navegación contraída conserva 80 px; la expandida conserva 232 px a 1440 y 248 px a 1920. Se comprueban iconos de 20 px, visibilidad de etiquetas, geometría dentro de la barra y persistencia tras recargar. El tema sistema sigue cambios claro/oscuro del sistema emulado y persiste como `system`, sin convertirse en una preferencia fija.

Se ejecutan reglas axe WCAG A/AA, 2.1 AA y 2.2 AA en todas las rutas a 1440 y 390 px en los dos temas. Se complementan con mediciones de luminancia para texto, enlaces, selección, estados, series gráficas y campos editables. Texto normal: mínimo 4,5:1; gráficos esenciales y límites necesarios de campos: mínimo 3:1. Referencias: [W3C 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) y [W3C 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Los bordes decorativos y los elementos redundantes respecto a información textual se evalúan según su función; no se exige 3:1 indiscriminadamente a todos los colores.

| Elemento | Claro | Oscuro |
|---|---:|---:|
| Texto principal sobre superficie | 17,06:1 | 14,63:1 |
| Texto secundario sobre superficie | 6,28:1 | 8,40:1 |
| Serie EV sobre superficie | 5,90:1 | 6,17:1 |
| Serie PV sobre superficie | 3,46:1 | 8,93:1 |
| Serie AC sobre superficie | 3,97:1 | 7,44:1 |
| Borde de campo: peor fondo adyacente comprobado | 3,10:1 | 3,51:1 |

Los números de la tabla se redondean para su lectura; las comprobaciones utilizan el valor sin redondear. También se comprueban formularios y tablas mediante axe, y reflujo equivalente a ampliación del 200 % en las 16 rutas y ambos temas. No se han generado capturas nuevas para acreditar estas comprobaciones: se utilizan DOM, estilos calculados, geometría y pruebas funcionales.

### Integraciones, sesiones y permisos

Se conservan las rutas independientes y las capacidades CSV/XLSX, PDF, reporting y ZIP dimensional. No se añaden conexiones a Jira, Power BI Service, PBIX ni sincronización automática. GitHub requiere token y repositorio para considerarse configurado; configuración y última sincronización guardada no se presentan como una prueba de conectividad actual. Las pruebas de GitHub usan respuestas simuladas y verifican exclusión de pull requests e idempotencia. Se revisa el bucle de paginación en el código; no se sincroniza ningún repositorio externo en esta revisión.

Se comprueban login, cookie HttpOnly/SameSite, CSRF, origen permitido, caducidad, logout, preferencias, contraseña y permisos del servidor. Un usuario de consulta no puede exportar, importar ni administrar. Las medidas DAX documentadas se conservan íntegramente.

## Conservación y control de cambios

- Las pruebas de escritura y exportación se ejecutan contra una API temporal con SQLite en `/tmp`, separada de la instalación principal. Sus puertos son 18092 y 15192, con red Docker propia y sin volúmenes persistentes.
- PostgreSQL solo se consulta para contrastar números y verificar conservación. No se reinicializa, no se ejecutan fixtures destructivos contra él y no se elimina ningún volumen.
- Se comparan recuentos y una huella de proyectos, cortes, entregables, usuarios/preferencias, importaciones e historial de informes antes y después de la revisión. La comparación final es idéntica: 12 proyectos, 144 cortes, 288 entregables, 12 importaciones y 59 entradas del historial de informes. La huella que incluye usuarios y preferencias también coincide. El identificador del contenedor PostgreSQL permanece igual, y la API actualizada responde correctamente a su comprobación de salud.
- Se verifican por SHA-256 **48 recursos protegidos**: identidad, capturas, ejemplos y documentación DAX. Se conservan sin cambios respecto al inicio de esta revisión.
- Las modificaciones locales previas permanecen. No se modifican otros proyectos. Solo se actualizan los servicios locales API/web de Delivery Intelligence para revisar las correcciones; la base de datos permanece en su contenedor existente.
- No se ejecuta `git commit` ni `git push`. No hay publicación externa ni nuevas capturas definitivas.

## Límites pendientes

1. Las comprobaciones de accesibilidad automatizadas, de contraste y de teclado no constituyen una certificación WCAG completa. No se ha realizado una sesión con lector de pantalla ni zoom nativo manual; el 200 % es una emulación de espacio y escala efectiva.
2. No se han ejecutado Excel nativo ni Power BI Desktop/Service. Se verifican los valores, fórmulas, formatos y fechas guardados en XLSX y los contenidos de PDF; no se acredita recálculo nativo de todos los motores. DAX permanece documentado, sin validación nativa.
3. Las pruebas de integración que escriben usan SQLite aislado. No se repite la suite contra PostgreSQL para respetar la instrucción de no reinicializarlo; PostgreSQL se valida mediante consultas de solo lectura y arranque de la API local existente.
4. No se realizan pruebas de carga, pentest externo ni sincronizaciones reales con servicios externos.
5. Se conservan avisos no bloqueantes: anotaciones de Zod eliminadas por Rollup, paquete de gráficos de unos 511 kB minificado y deprecaciones de las herramientas FastAPI/Starlette de pruebas/telemetría. Las auditorías no encuentran vulnerabilidades conocidas en los locks examinados; no garantizan ausencia de vulnerabilidades.
6. La revisión visual final mediante nuevas capturas y cualquier publicación en GitHub requieren el siguiente paso de aprobación indicado por la propietaria.

La evidencia técnica detallada, los logs y los archivos temporales se encuentran en `.local/qa/release-20261213/`, excluidos de Git.

## Verificación final de publicación — 14/12/2026

- Backend: 68 pruebas aprobadas.
- Frontend: 5 pruebas aprobadas.
- Playwright: 27 pruebas aprobadas en un entorno QA independiente.
- Total: 100 pruebas aprobadas.
- Auditoría npm: 0 vulnerabilidades conocidas.
- Compilación Docker, ESLint, TypeScript y Ruff: correctos.
- 38 capturas únicas verificadas dimensionalmente.
- 10 archivos de demostración generados y verificados estructuralmente.
- Entorno QA separado de PostgreSQL principal.
- Galería disponible en [gallery.md](gallery.md).

La comprobación automatizada no constituye una certificación
de seguridad ni de accesibilidad completa.
