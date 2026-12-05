# ETL e importaciones

Flujo: archivo → extracción → vista previa → mapeo → validación → confirmación → persistencia → agregación.

CSV UTF-8 con coma como delimitador o XLSX. Máximo 5 MB, 10.000 filas y 25 MB descomprimidos para XLSX. Solo se procesa la primera hoja. Las fórmulas de Excel no se ejecutan durante la importación. No se admiten macros ni otros formatos.

Campos obligatorios: `project_id,date,bac,pv,ev,ac,currency`. Las columnas pueden mapearse a otros nombres. Fechas ISO YYYY-MM-DD y cantidades con punto decimal, hasta dos decimales. No se aceptan importes negativos, NaN, infinitos ni valores superiores a NUMERIC(16,2). PV y EV no superan BAC. AC puede superar BAC para representar sobrecostes.

El proyecto debe existir y su moneda debe coincidir. No se realiza conversión de divisas. Clave de idempotencia: proyecto y fecha. Los duplicados del archivo y las claves existentes se rechazan. No existe actualización silenciosa de snapshots.

Cada lote conserva el archivo identificado por nombre, filas válidas, errores y duplicados. No conserva el binario original. La confirmación bloquea el lote, revalida contra el estado actual y guarda en una transacción. Reconfirmar el mismo lote no vuelve a insertar. Un conflicto concurrente devuelve HTTP 409.

La calidad mostrada es `100 × filas válidas / filas evaluadas` de todos los lotes de validación. Cada fila tiene una categoría terminal, válida o rechazada; los duplicados son un subtipo de rechazo. Revalidar un archivo crea otro lote y vuelve a contar sus filas como una nueva evaluación. No se mezclan estos controles con una supuesta puntuación global empresarial. La semilla se excluye de la tasa.

Completitud, validez, unicidad y consistencia son reglas de rechazo. La actualidad se informa por fecha de referencia; no tiene aún un SLA configurable por fuente. El sistema no convierte la ausencia de importaciones en 100 % de calidad.
