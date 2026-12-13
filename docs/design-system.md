# Identidad y sistema visual DI

Identidad definitiva: D geométrica en marino e i azul, con espacio negativo diagonal, reconstruidas a partir de la imagen aportada en el encargo del 11/12/2026. El maestro vectorial está en `backend/app/assets/symbol.svg`. No se utiliza la anterior marca de hexágonos ni la identidad Editorial. El script `frontend/scripts/prepare-brand.mjs` genera los isotipos claro, oscuro y monocromático, logotipos horizontales, favicon e icono de aplicación. Los SVG horizontales incluyen sus trazados directamente; no dependen de una imagen enlazada. La tipografía del texto horizontal usa Arial para aproximar la referencia; la interfaz utiliza IBM Plex Sans alojada localmente.

| Función | Claro | Oscuro |
|---|---|---|
| Fondo | #F4F7FB | #10151E |
| Navegación | #FBFCFE | #131A25 |
| Superficie | #FFFFFF | #1B222D |
| Superficie secundaria | #EEF3FA | #232D3B |
| Texto | #101C30 | #F0F5FF |
| Texto secundario | #526179 | #B0BDCF |
| Borde | #DCE3EE | #354052 |
| Acento | #1768D9 | #5AA8FF |
| Selección | #DEEDFF | #193D60 |
| Enlace | #125DBF | #8BC3FF |
| Estado favorable | #146641 | #8AE0B0 |
| Estado desfavorable | #B42332 | #FFABB4 |

La marca mantiene #091B40 y #1768D9 en claro; únicamente cambia a #F1F5FC y #72B5FA en oscuro para garantizar su legibilidad. El favicon y el icono incorporan un fondo claro que protege la geometría en las pestañas de cualquier tema. `brand.py` reproduce los mismos trazados M/L/C/Z y su espacio negativo en PDF.

Una sola familia principal: IBM Plex Sans, pesos 400/500/600. Títulos de página 26–28 px, paneles 17–18 px, KPI 24–32 px, interfaz 13–14 px y metadatos 12 px. Importes y métricas emplean cifras tabulares, EUR, formato es-ES y fechas DD/MM/AAAA. Las marcas temporales usan Europe/Madrid.

El dashboard usa 12 columnas, separación de 16 px (12 px en móvil) y paneles adaptados a su contenido. Claro conserva seis KPI, estado, resumen EVM, rendimiento, curva EVM, indicadores, operación, calidad y alertas. Oscuro conserva cinco KPI, evolución CPI/SPI, estado y resumen EVM, comparación financiera, operación, calidad y tabla de cinco proyectos con alertas. Los datos se consultan al backend. No se fabrican variaciones frente al periodo anterior ni se redibuja la serie para imitar la referencia: la semilla persistida produce incrementos mensuales constantes.

La profundidad procede de sombras suaves, bordes y degradados tonales discretos. Verde, rojo y ámbar comunican estados; las etiquetas permiten interpretarlos sin depender del color. Los gráficos tienen leyendas, unidades, tooltips y controles reales. La visualización EVM permite alternar mensual/acumulado y mostrar u ocultar series; el gráfico de rendimiento permite seleccionar CPI, SPI o ambos.

La navegación ofrece rutas independientes, selección activa, contracción persistente, panel móvil, búsqueda Cmd/Ctrl+K, acceso por teclado y retorno del navegador. Los diálogos confinan el foco y permiten Escape. Las tablas amplias usan regiones con desplazamiento interno. Se respeta movimiento reducido. La revisión con axe no sustituye una auditoría manual completa con tecnologías de asistencia.
