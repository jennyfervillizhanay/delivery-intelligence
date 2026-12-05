# Reporting

Un único informe de portafolio filtrado reúne información ejecutiva, financiera y operativa. Una selección de proyecto produce un informe individual. Los endpoints exigen permiso de exportación.

- PDF: documento vectorial paginado, identidad Editorial, resumen, curva EVM, tabla de proyectos y criterios de cálculo. Encabezados repetidos y numeración de páginas.
- XLSX: resumen, portafolio, históricos, definiciones, cálculo EVM con fórmulas, rendimiento operativo y calidad de importación. Incluye tabla estructurada, filtros, inmovilización, formatos numéricos y gráfico. Las fórmulas de Cálculo EVM enlazan a los valores del Portafolio y se recalculan al abrir en Excel. Los resultados de la API se mantienen como valores numéricos verificables.
- CSV: UTF-8 con BOM, coma y entrecomillado estándar. No es un archivo Excel.
- ZIP dimensional: dimensiones y hechos para herramientas BI.

Ejecuta `./scripts/generate-examples.sh` para regenerar los ejemplos. Los ejemplos de `examples/portfolio-demo.*` se generan desde PostgreSQL y el mismo motor que la API. Son datos sintéticos, no resultados comerciales. La tasa de calidad se refiere al historial de validación completo y no se restringe por los filtros financieros; el documento identifica su denominador.

Los PDF se revisan tras renderizar sus páginas. El XLSX se vuelve a abrir con OpenPyXL y se renderiza con una biblioteca compatible. La sesión de Microsoft Excel no está accesible en este entorno, por lo que su comportamiento nativo completo no se da por verificado. No se han generado tablas dinámicas nativas.

No hay programador de informes ni envío de correo. La aplicación no muestra controles de programación que simulen estas funciones.
