# Modelo dimensional

El endpoint protegido `/api/datasets/star-schema` genera un ZIP de cuatro CSV UTF-8. El archivo de ejemplo se encuentra en `examples/power-bi-dataset.zip`.

| Tabla | Granularidad | Clave / relaciones |
|---|---|---|
| dim_project | Un proyecto | project_id único; incluye departamento, programa, estado y moneda |
| dim_date | Una fecha natural presente en los hechos | date ISO única; año, trimestre, mes y día |
| fact_performance | Un proyecto por corte | project_id + date; BAC, PV, EV, AC, origen, importación, versión |
| fact_delivery | Un entregable | activity_id; FK proyecto y fechas de creación, inicio, vencimiento y finalización |

```mermaid
flowchart TD
  DP[dim_project] --> FP[fact_performance]
  DD[dim_date] --> FP
  DP --> FD[fact_delivery]
  DD --> FD
```

Relaciones 1:N y dirección única desde dimensiones a hechos. Usa una relación activa de fecha para cada hecho y relaciones inactivas o dimensiones de fecha por rol para creación, vencimiento y finalización. `milestone` y `on_time` son 0/1; `on_time` es nulo cuando no existe finalización.

La exportación respeta proyecto, departamento, programa, estado y moneda. Los snapshots se acotan al periodo. Los entregables incluyen los completados o con vencimiento en ese periodo; conserva todas sus fechas para analizar cohortes. La dimensión de fechas cubre esas fechas, aunque alguna quede fuera del periodo financiero.

PV, EV, AC y BAC son semiaditivos: se suman entre proyectos de la misma moneda y fecha de corte; no se suman a lo largo del tiempo. Para reproducir un corte con proyectos sin snapshot en el intervalo, exporta también los cortes anteriores necesarios. La API usa el último snapshot disponible de cada proyecto a fecha final, incluso si es anterior al inicio del periodo.

El paquete es una extracción del modelo operacional. No existe aún materialización de hechos en un data warehouse separado, dimensión de equipos ni historial SCD de cambios organizativos.
