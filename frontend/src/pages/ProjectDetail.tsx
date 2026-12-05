import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { api, dateLabel } from "../api";
import { Financial, Kpis, Operational } from "../components/analytics";
import { EVMChart } from "../components/charts";
import { Empty, Panel, Status } from "../components/ui";
import type { Dashboard, Filters, Project } from "../types";
import { Indicators } from "./Indicators";
import { Reports } from "./Reports";
export function ProjectDetail({ filters }: { filters: Filters }) {
  const { id } = useParams();
  const [tab, setTab] = useState("Resumen");
  const query = useQuery({
    queryKey: ["project", id, filters],
    queryFn: () =>
      api<Dashboard>(
        "/dashboard?" + new URLSearchParams({ ...filters, project: id || "" }),
      ),
  });
  const activities = useQuery({
    queryKey: ["activities", id],
    queryFn: () =>
      api<
        {
          id: number;
          name: string;
          created: string;
          started: string | null;
          due: string;
          completed: string | null;
          milestone: boolean;
        }[]
      >("/projects/" + id + "/activities"),
  });
  const data = query.data;
  const p: Project | undefined = data?.projects[0];
  if (!data) return <Empty>Cargando ficha analítica…</Empty>;
  if (!p) return <Empty>El proyecto no tiene datos en la selección.</Empty>;
  return (
    <>
      <Panel title={p.name} action={<Status value={p.status} />}>
        <div className="project-meta">
          <span>{p.id}</span>
          <span>{p.department}</span>
          <span>{p.program}</span>
          <span>{p.owner}</span>
        </div>
        <p className="small muted">
          Origen: {p.source} · Corte {dateLabel(p.date)} · {p.currency}
        </p>
      </Panel>
      <div className="tabs">
        {[
          "Resumen",
          "Financiero",
          "Operativo",
          "Indicadores",
          "Históricos",
          "Calidad",
          "Informes",
        ].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === "Resumen" && (
        <>
          <Kpis data={data} />
          <EVMChart history={data.history} currency={data.currency} />
        </>
      )}
      {tab === "Financiero" && <Financial data={data} />}
      {tab === "Operativo" && (
        <>
          <Operational data={data} />
          <Panel title="Entregables de origen">
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Entregable</th>
                    <th>Creación</th>
                    <th>Inicio</th>
                    <th>Vencimiento</th>
                    <th>Completado</th>
                    <th>Hito</th>
                  </tr>
                </thead>
                <tbody>
                  {activities.data?.map((a) => (
                    <tr key={a.id}>
                      <td>{a.name}</td>
                      <td>{dateLabel(a.created)}</td>
                      <td>{dateLabel(a.started)}</td>
                      <td>{dateLabel(a.due)}</td>
                      <td>
                        {a.completed ? dateLabel(a.completed) : "Pendiente"}
                      </td>
                      <td>{a.milestone ? "Sí" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
      {tab === "Indicadores" && <Indicators data={data} />}
      {tab === "Históricos" && (
        <EVMChart history={data.history} currency={data.currency} />
      )}
      {tab === "Calidad" && (
        <Panel title="Trazabilidad">
          <p>
            Los snapshots se validan con importes decimales, moneda única y
            clave de proyecto y fecha. El valor ganado es independiente del
            coste real.
          </p>
          <p className="small muted">{p.source}</p>
        </Panel>
      )}
      {tab === "Informes" && (
        <Reports filters={{ ...filters, project: p.id }} notify={() => {}} />
      )}
    </>
  );
}
