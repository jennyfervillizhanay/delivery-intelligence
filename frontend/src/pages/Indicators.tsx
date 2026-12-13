import { useState } from "react";
import { Link } from "react-router-dom";
import { dateLabel, money, number } from "../api";
import { Modal } from "../components/ui";
import type { Dashboard } from "../types";
export const indicatorDefinitions = [
  [
    "cpi",
    "CPI",
    "Índice de rendimiento de costes",
    "EV / AC",
    "Un valor superior a 1 indica eficiencia favorable en costes. Se excluyen denominadores cero.",
    "ratio",
  ],
  [
    "spi",
    "SPI",
    "Índice de rendimiento del cronograma",
    "EV / PV",
    "Compara valor ganado con la línea base temporal. No expresa días de retraso.",
    "ratio",
  ],
  [
    "pv",
    "PV",
    "Valor planificado",
    "BAC × avance planificado acumulado",
    "Presupuesto del trabajo que debería haberse completado según la línea base.",
    "money",
  ],
  [
    "ev",
    "EV",
    "Valor ganado",
    "BAC × avance real validado",
    "Valor presupuestado del trabajo realizado. No se obtiene a partir del gasto.",
    "money",
  ],
  [
    "ac",
    "AC",
    "Coste real",
    "Suma de costes incurridos",
    "Coste acumulado a la fecha de corte. Moneda única por agregación.",
    "money",
  ],
  [
    "cv",
    "CV",
    "Desviación de costes",
    "EV − AC",
    "Un resultado positivo es favorable respecto al valor ganado.",
    "money",
  ],
  [
    "sv",
    "SV",
    "Desviación de planificación",
    "EV − PV",
    "Diferencia expresada en importe; no convertir directamente en días.",
    "money",
  ],
  [
    "otd",
    "OTD",
    "Entregas a tiempo",
    "100 × entregas puntuales / completadas",
    "Solo incluye entregas completadas dentro del periodo y con vencimiento conocido.",
    "percent",
  ],
  [
    "milestone_rate",
    "Hitos",
    "Cumplimiento de hitos",
    "100 × hitos puntuales / hitos con vencimiento en periodo",
    "Un hito pendiente vencido se incluye en el denominador.",
    "percent",
  ],
  [
    "throughput",
    "Entregas completadas",
    "Entregas completadas",
    "Recuento de entregas finalizadas en periodo",
    "Unidad: entregas, no puntos.",
    "count",
  ],
  [
    "lead_time",
    "Tiempo total",
    "Tiempo desde creación",
    "Mediana(fecha fin − fecha creación)",
    "Días naturales. Solo fechas válidas y entregas finalizadas en periodo.",
    "days",
  ],
  [
    "cycle_time",
    "Tiempo de ciclo",
    "Tiempo desde inicio",
    "Mediana(fecha fin − fecha inicio)",
    "Días naturales. Se excluyen registros sin fecha de inicio.",
    "days",
  ],
] as const;
export function Indicators({ data }: { data: Dashboard }) {
  const [selected, setSelected] = useState<
    (typeof indicatorDefinitions)[number] | null
  >(null);
  return (
    <>
      <div className="indicator-grid">
        {indicatorDefinitions.map((d) => (
          <button
            className="panel indicator-card"
            key={d[0]}
            onClick={() => setSelected(d)}
          >
            <span className="eyebrow">{d[1]}</span>
            <h2>{d[2]}</h2>
            <strong>
              {d[5] === "money"
                ? money(data.summary[d[0]], data.currency)
                : number(data.summary[d[0]], d[5] === "count" ? 0 : 2)}
              {d[5] === "percent" ? " %" : d[5] === "days" ? " días" : ""}
            </strong>
            <span className="small muted">Consultar fórmula y procedencia</span>
          </button>
        ))}
      </div>
      {selected && (
        <Modal title={selected[2]} onClose={() => setSelected(null)}>
          <div className="formula">{selected[3]}</div>
          <p>{selected[4]}</p>
          <dl className="definition">
            <dt>Granularidad</dt>
            <dd>
              Proyecto / fecha de referencia; ratios agregados por cociente de
              sumas.
            </dd>
            <dt>Procedencia</dt>
            <dd>Snapshots y entregables persistidos · motor evm-1.</dd>
            <dt>Fecha de referencia</dt>
            <dd>{dateLabel(data.reference)}</dd>
            <dt>Frecuencia</dt>
            <dd>Tras cada importación confirmada.</dd>
          </dl>
          <h3>Registros subyacentes</h3>
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Tabla de datos desplazable"
          >
            <table>
              <thead>
                <tr>
                  <th>Proyecto</th>
                  <th>Valor</th>
                </tr>
              </thead>
              <tbody>
                {data.projects.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={"/proyectos/" + p.id}>{p.name}</Link>
                    </td>
                    <td>{number(p[selected[0]])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </>
  );
}
