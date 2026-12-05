# Power BI y DAX

Se entrega un paquete ZIP de datos importables. No se entrega un PBIX ni un dashboard publicado. Power BI Desktop no se ha ejecutado en este Mac y no se ha conectado Power BI Service.

1. Descarga Modelo dimensional desde Informes y extrae el ZIP.
2. Importa los cuatro CSV como texto/CSV, delimitador coma y UTF-8. Convierte importes con configuración regional que reconozca el punto decimal; no conviertas los identificadores en números.
3. Tipifica fechas como Date y valores financieros como decimal fijo. Declara `dim_date` como tabla de fechas; para un calendario continuo amplíala en Power Query manteniendo una fila por día.
4. Relaciona `dim_project[project_id]` 1:N con ambas tablas de hechos. Relaciona `dim_date[date]` 1:N con `fact_performance[date]` y, de forma activa, con `fact_delivery[completed_date]`.
5. Mantén una única moneda en cada vista. Para hechos financieros selecciona un corte, no sumes valores de meses distintos.

Las medidas siguientes reproducen los cocientes de sumas del backend. Los indicadores financieros toman el último snapshot de cada proyecto a fecha de corte. Exporta también los snapshots anteriores al inicio del periodo si quieres conservar proyectos sin un corte dentro del rango.

```dax
EV Corte =
VAR Corte = MAX(dim_date[date])
RETURN
SUMX(
    VALUES(dim_project[project_id]),
    VAR UltimaFecha =
        CALCULATE(
            MAX(fact_performance[date]),
            REMOVEFILTERS(dim_date),
            fact_performance[date] <= Corte
        )
    RETURN
        CALCULATE(
            SUM(fact_performance[ev]),
            REMOVEFILTERS(dim_date),
            fact_performance[date] = UltimaFecha
        )
)
```

Crea `PV Corte`, `AC Corte` y `BAC Corte` repitiendo el mismo patrón con las columnas `pv`, `ac` y `bac`. La selección de moneda se aplica en `dim_project`; no elimines ese filtro.

```dax
CPI = DIVIDE([EV Corte], [AC Corte])
SPI = DIVIDE([EV Corte], [PV Corte])
CV = [EV Corte] - [AC Corte]
SV = [EV Corte] - [PV Corte]
EAC CPI constante = DIVIDE([BAC Corte], [CPI])
ETC = [EAC CPI constante] - [AC Corte]
VAC = [BAC Corte] - [EAC CPI constante]
TCPI =
IF(
    [BAC Corte] > [AC Corte],
    DIVIDE([BAC Corte] - [EV Corte], [BAC Corte] - [AC Corte])
)
Entregas completadas =
COUNTROWS(
    FILTER(fact_delivery, NOT ISBLANK(fact_delivery[completed_date]))
)
Entregas puntuales =
CALCULATE([Entregas completadas], fact_delivery[on_time] = 1)
OTD = DIVIDE([Entregas puntuales], [Entregas completadas])
Throughput = [Entregas completadas]
Lead time mediano =
MEDIANX(
    FILTER(fact_delivery, NOT ISBLANK(fact_delivery[completed_date])),
    DATEDIFF(fact_delivery[created_date], fact_delivery[completed_date], DAY)
)
Cycle time mediano =
MEDIANX(
    FILTER(
        fact_delivery,
        NOT ISBLANK(fact_delivery[started_date]) &&
        NOT ISBLANK(fact_delivery[completed_date])
    ),
    DATEDIFF(fact_delivery[started_date], fact_delivery[completed_date], DAY)
)
```

Formatea OTD como porcentaje; a diferencia de la API, esta medida devuelve una fracción entre 0 y 1. Para hitos con vencimiento en periodo utiliza una relación de fecha por rol sobre `due_date`, sin conservar simultáneamente el filtro de finalización. Así se incluyen los hitos pendientes en el denominador.

`DIVIDE` conserva BLANK cuando el denominador es cero. No lo sustituyas por cero. La suma histórica de EV no es el EV del portafolio. El conjunto de datos no demuestra actualización automática ni una integración activa.

Las pruebas del motor verifican algebraicamente las fórmulas equivalentes con casos conocidos. La sintaxis DAX se documenta para implementación y no ha sido ejecutada en Power BI Desktop; su validación nativa queda pendiente.
