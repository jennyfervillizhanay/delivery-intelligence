# Informes y exportaciones

El generador separa seis tipos (ejecutivo, financiero, operativo, rendimiento por proyecto, indicadores y calidad) de sus formatos PDF, XLSX y CSV. El ZIP es un modelo dimensional independiente del tipo de informe. Periodo, departamento, proyecto, programa, estado, responsable, fuente y límites de CPI se resuelven en el mismo motor analítico de la API. Indicadores permite elegir métricas dentro de una lista validada.

La previsualización muestra hasta ocho filas del dataset tipado; la descarga contiene todos los resultados. El historial personal registra únicamente generaciones correctas, con tipo, formato, filtros, tamaño, número de proyectos y fecha real. No guarda el binario ni simula un archivo descargable anterior. Los endpoints exigen permiso de exportación.

- PDF ejecutivo: resumen, curva EVM acumulada, rendimiento por proyecto, criterios, procedencia, corte y numeración. Los importes de detalle conservan céntimos. Los informes amplios dividen columnas en bandas con identificación repetida y encabezados por página para conservar legibilidad.
- XLSX ejecutivo: resumen, portafolio, históricos, definiciones, cálculo EVM con fórmulas, rendimiento operativo y ambos ámbitos de calidad. Tablas estructuradas, filtros, inmovilización, formatos numéricos, formato condicional y gráficos. Las fórmulas enlazan al Portafolio y solicitan recálculo al abrir; los resultados de API permanecen disponibles como valores numéricos.
- XLSX específico: resumen y detalle tipado, fechas reales, porcentajes fraccionarios, moneda, filtros, tabla, encabezados inmovilizados y resaltado de desviaciones negativas.
- CSV: UTF-8 con BOM, coma y entrecomillado estándar; no equivale a un libro Excel. Los textos externos se protegen frente a fórmulas.
- ZIP dimensional: dimensiones, hechos, claves, relaciones y granularidad documentadas. No es PBIX ni conexión activa con Power BI Service.

El isotipo PDF se interpreta desde el mismo SVG maestro de la aplicación. La fecha del escenario sintético se diferencia de la fecha real de generación. La tasa de calidad analítica usa snapshots disponibles hasta el corte y entregables del periodo; importaciones usa evaluaciones por lote y respeta el alcance seleccionado, conservando errores sin proyecto/fecha en la vista global.

Ejecuta `./scripts/generate-examples.sh` para regenerar `examples/portfolio-demo.*`, `financial-demo.*`, `quality-demo.*` y el ZIP desde la base persistida. Todos son ejemplos sintéticos; los lotes rechazados del historial pueden cambiar con las pruebas del importador. No se modifican los datos para mejorar las puntuaciones.

Se renderizan las páginas PDF y las hojas XLSX para revisar su presentación. Los libros se vuelven a abrir con OpenPyXL; una biblioteca compatible permite calcular e inspeccionar fórmulas y renderizar hojas. Los separadores regionales de su renderizador pueden diferir de los mostrados por Excel en español. No se ha verificado la aplicación nativa Microsoft Excel ni generado tablas dinámicas nativas.

No hay programador ni entrega por correo. La aplicación no muestra controles que simulen estas funciones.
