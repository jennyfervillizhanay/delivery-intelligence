import { Link } from "react-router-dom";
import { dateLabel, money, number } from "../api";
import { Empty, Panel, Status } from "../components/ui";
import type { Dashboard } from "../types";
export function ProjectDirectory({ data }: { data: Dashboard }) {
  return (
    <>
      <p className="module-intro">
        Fichas individuales de proyecto. Utiliza el portafolio para comparar
        inversiones en una tabla.
      </p>
      <div className="project-directory">
        {data.projects.map((p) => (
          <Panel
            key={p.id}
            title={p.name}
            action={<span className="technical-id">{p.id}</span>}
          >
            <div className="project-meta">
              <Status value={p.operational_status} />
              <Status value={p.health} />
            </div>
            <dl className="definition">
              <dt>Departamento</dt>
              <dd>{p.department}</dd>
              <dt>Responsable</dt>
              <dd>{p.owner}</dd>
              <dt>Presupuesto</dt>
              <dd>{money(p.bac, p.currency)}</dd>
              <dt>CPI / SPI</dt>
              <dd>
                {number(p.cpi)} / {number(p.spi)}
              </dd>
              <dt>Corte</dt>
              <dd>{dateLabel(p.date)}</dd>
            </dl>
            <Link className="button" to={"/proyectos/" + p.id}>
              Consultar ficha
            </Link>
          </Panel>
        ))}
      </div>
      {!data.projects.length && (
        <Empty>No hay proyectos con los filtros seleccionados.</Empty>
      )}
    </>
  );
}
