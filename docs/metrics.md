# Indicadores y criterios de cálculo

Versión de cálculo `evm-1`. Los importes están en la moneda original del proyecto. Cada consulta exige una sola moneda; no hay conversión implícita. Los nulos y los denominadores cero se presentan como no disponibles.

| Indicador | Fórmula | Unidad y población | Interpretación |
|---|---|---|---|
| BAC | Presupuesto al finalizar del snapshot | Moneda / proyecto / corte | Presupuesto aprobado del escenario |
| PV | BAC × avance planificado acumulado | Moneda / proyecto / corte | Trabajo presupuestado según línea base |
| EV | BAC × avance real validado | Moneda / proyecto / corte | Trabajo realizado valorado a presupuesto |
| AC | Coste incurrido acumulado | Moneda / proyecto / corte | Gasto real del escenario |
| CV | EV − AC | Moneda | Positivo favorable respecto al valor ganado |
| SV | EV − PV | Moneda | No representa días de retraso |
| CPI | ΣEV / ΣAC | Ratio | Superior a 1: eficiencia favorable de costes |
| SPI | ΣEV / ΣPV | Ratio | Inferior a 1: menos valor ganado que planificado |
| OTD | 100 × puntuales / completadas | % de entregables finalizados en periodo | Excluye pendientes del denominador |
| Hitos | 100 × hitos puntuales / hitos con vencimiento en periodo | % | Incluye hitos pendientes vencidos en denominador |
| Throughput | Recuento de completadas en periodo | Entregas | No son puntos de esfuerzo |
| Lead time | Mediana(finalización − creación) | Días naturales / completadas en periodo | Se conserva distribución de días |
| Cycle time | Mediana(finalización − inicio) | Días naturales / completadas con inicio | Excluye inicio ausente |

Los importes EVM son stocks acumulados a la fecha final. Las entregas, el throughput y los tiempos son flujos del periodo inicio/fin. La línea mensual EVM muestra la diferencia entre snapshots; el primer punto es el acumulado disponible, porque no se presupone un corte previo ausente. La semilla usa una línea base mensual lineal explícita. Los datos de EV son independientes de AC.

## Estimaciones

| Método | Fórmula | Hipótesis |
|---|---|---|
| CPI constante, principal | EAC = BAC / CPI | Eficiencia de costes actual persiste |
| Desviación atípica | EAC = AC + BAC − EV | Trabajo restante vuelve a eficiencia planificada |
| Eficiencia combinada | EAC = AC + (BAC − EV)/(CPI × SPI) | Costes y cronograma afectan al trabajo restante |
| ETC | EAC − AC | Coste estimado pendiente del método principal |
| VAC | BAC − EAC | Variación estimada al finalizar |
| TCPI | (BAC − EV)/(BAC − AC) | Eficiencia necesaria para cumplir BAC; no disponible si presupuesto restante ≤ 0 |

La API devuelve los tres métodos de EAC; la interfaz destaca el de CPI constante. Presupuesto restante = BAC − AC; no equivale a ETC. Las estimaciones no garantizan resultados futuros. No se inventan costes comprometidos.

Ejemplo verificable: BAC=1.000, PV=500, EV=400 y AC=450 dan CV=−50, SV=−100, CPI=0,8889, SPI=0,8, EAC principal=1.125, ETC=675, VAC=−125 y TCPI=1,0909. La prueba `test_known_evm` verifica también los otros métodos.

Las métricas se recalculan tras importaciones confirmadas. La referencia y el origen se muestran en la ficha. Las alertas comparan CPI y SPI con umbrales personales (0,95 inicial); cada corte se reconoce una sola vez por indicador/proyecto. No existe predicción automática.
