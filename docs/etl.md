# ETL e importaciones

Flujo: archivo → extracción → vista previa → mapeo → validación → confirmación → persistencia → agregación.

CSV UTF-8 con coma como delimitador o XLSX. Máximo 5 MB, 10.000 filas y 25 MB descomprimidos para XLSX. Solo se procesa la primera hoja. Las fórmulas de Excel no se ejecutan durante la importación. No se admiten macros ni otros formatos.

Campos obligatorios: `project_id,date,bac,pv,ev,ac,currency`. Las columnas pueden mapearse a otros nombres. Fechas ISO YYYY-MM-DD y cantidades con punto decimal, hasta dos decimales. No se aceptan importes negativos, NaN, infinitos ni valores superiores a NUMERIC(16,2). PV y EV no superan BAC. AC puede superar BAC para representar sobrecostes.

El proyecto debe existir y su moneda debe coincidir. No se realiza conversión de divisas. Clave de idempotencia: proyecto y fecha. Los duplicados del archivo y las claves existentes se rechazan. No existe actualización silenciosa de snapshots.

Cada lote conserva el archivo identificado por nombre, filas válidas, errores y duplicados. No conserva el binario original. La confirmación bloquea el lote, revalida contra el estado actual y guarda en una transacción. Reconfirmar el mismo lote no vuelve a insertar. Un conflicto concurrente devuelve HTTP 409.

La calidad de importación es `100 × filas válidas / filas evaluadas` de los lotes dentro del alcance seleccionado. Cada fila tiene una categoría terminal, válida o rechazada; los duplicados son un subtipo de rechazo. Revalidar crea otra evaluación. Las advertencias son no bloqueantes y pueden acompañar filas válidas, por ejemplo una fecha futura; no forman una categoría excluyente de la tasa. Sin evaluaciones se muestra Sin datos.

La calidad del conjunto disponible se calcula por separado: snapshots hasta el corte y actividades con vencimiento o finalización en el periodo. Evalúa completitud de campos obligatorios, validez, unicidad y consistencia. La ausencia de inicio/finalización opcionales no se considera error. Una fila puede incumplir varias reglas pero solo cuenta una vez en el total con incidencias. Se muestran reglas, denominadores y campos afectados; la semilla participa en este ámbito y se identifica como sintética.

Los fallos de lectura de archivos no se cuentan como filas rechazadas: tienen un registro propio de procesamiento con fecha, archivo saneado y mensaje. La actualidad se calcula desde la última incorporación confirmada/sincronización, con SLA persistente por fuente. Un archivo solo validado sin registros confirmados no se presenta actualizado. La semilla se muestra como Escenario simulado, sin falsa frescura empresarial.

El registro de fuentes permite consultar procedencia, recuento, errores e historial, modificar nombre/SLA con permisos de administrador y abrir las acciones reales de importación o GitHub. Las fuentes de archivo proceden de lotes; no existe un editor arbitrario de conectores. Un token GitHub configurado sin sincronización correcta se presenta Sin verificar.

## Alcance del filtro de fuente

El filtro de fuente selecciona cortes financieros por su procedencia y limita los proyectos del análisis a los que tienen esos cortes. También se aplica a `fact_performance.csv` de la exportación dimensional. Los indicadores y hechos operativos usan los entregables de esos proyectos en el periodo; no se atribuye a un archivo financiero la procedencia de los entregables. En esta versión los entregables se cargan mediante la semilla de demostración, sin importación operativa. Su identificación sintética se conserva al importar nuevos cortes financieros.
