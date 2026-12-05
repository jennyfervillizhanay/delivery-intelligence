import { ShieldCheck } from "lucide-react";
import { QualitySummary } from "../components/analytics";
import { Empty, Panel } from "../components/ui";
import type { Dashboard } from "../types";
export function Quality({ data }: { data: Dashboard }) {
  return (
    <>
      <QualitySummary data={data} />
      <Panel title="Reglas de validación">
        <div className="rule-grid">
          {[
            ["Completitud", "Todos los campos del snapshot son obligatorios."],
            [
              "Validez",
              "Fecha ISO y cantidades decimales no negativas, de hasta dos decimales.",
            ],
            [
              "Unicidad",
              "Proyecto + fecha. Duplicados rechazados; no se sobrescriben.",
            ],
            [
              "Consistencia",
              "Proyecto existente; EV y PV ≤ BAC; moneda compatible.",
            ],
            [
              "Actualidad",
              "La fecha de referencia se muestra en cada vista. La antigüedad no implica por sí sola un error.",
            ],
          ].map(([title, text]) => (
            <div key={title}>
              <ShieldCheck size={19} />
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Registros rechazados">
        {!data.quality.issues.length ? (
          <Empty>No se han registrado errores de importación.</Empty>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Fuente</th>
                  <th>Fila</th>
                  <th>Tipo</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {data.quality.issues.map((i, n) => (
                  <tr key={n}>
                    <td>{i.filename}</td>
                    <td>{i.row}</td>
                    <td>{i.kind}</td>
                    <td>{i.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="small muted">
          La calidad de importación usa todo el historial de cargas. Los filtros
          de proyecto y periodo afectan a la analítica, no a este registro de
          validación.
        </p>
      </Panel>
    </>
  );
}
