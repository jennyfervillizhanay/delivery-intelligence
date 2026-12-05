import { Database } from "lucide-react";
import { Link } from "react-router-dom";
import { dateLabel } from "../api";
import { Panel, Status } from "../components/ui";
import type { Dashboard } from "../types";
export function Sources({ data }: { data: Dashboard }) {
  return (
    <>
      <Panel title="Fuentes de datos">
        <div className="source-card">
          <Database size={26} />
          <div>
            <h3>Conjunto sintético reproducible</h3>
            <p className="muted">Semilla 42 · 12 proyectos · EUR · 2026</p>
          </div>
          <Status value="Disponible" />
        </div>
        <p>
          Snapshots financieros acumulados y entregables. Los valores
          planificados proceden de una línea base sintética mensual y el valor
          ganado, de avances sintéticos independientes del gasto.
        </p>
        <p className="small muted">
          Fecha de referencia seleccionada: {dateLabel(data.reference)}. No
          representan resultados empresariales reales.
        </p>
      </Panel>
      <Panel title="Archivos importados">
        <p>
          Las cargas CSV y XLSX conservan su lote de origen, fecha de
          importación y filas rechazadas. Las confirmaciones son idempotentes.
        </p>
        <Link className="button" to="/importaciones">
          Abrir importaciones
        </Link>
      </Panel>
    </>
  );
}
