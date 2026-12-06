import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, dateLabel, download, number, timestamp } from "../api";
import { Empty, Modal, Panel, Status } from "../components/ui";
import type { Dashboard, Issue, Source } from "../types";
export function Quality({
  data,
  canExport = false,
}: {
  data: Dashboard;
  canExport?: boolean;
}) {
  const [tab, setTab] = useState("Registros analíticos"),
    [selected, setSelected] = useState<Issue | null>(null),
    [error, setError] = useState("");
  const processing = useQuery({
    queryKey: ["processing-events"],
    queryFn: () =>
      api<
        {
          id: number;
          filename: string;
          message: string;
          created: string;
          status: number;
        }[]
      >("/processing-events"),
  });
  const sources = useQuery({
    queryKey: ["sources"],
    queryFn: () => api<Source[]>("/sources"),
  });
  const q = data.quality,
    a = q.available;
  const [busy, setBusy] = useState(false);
  const exportIssues = async () => {
    setBusy(true);
    try {
      await download(
        "/reports/csv?" +
          new URLSearchParams({ ...data.filters, report_type: "quality" }),
        "incidencias-calidad.csv",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="quality-scopes">
        <Panel title="Registros analíticos disponibles">
          <strong className="metric-value">
            {a.rate == null ? "Sin datos" : number(a.rate, 1) + " %"}
          </strong>
          <p>
            {a.valid} válidos de {a.total} evaluados.
          </p>
          <p className="small muted">{a.denominator}</p>
        </Panel>
        <Panel title="Calidad de las importaciones">
          <strong className="metric-value">
            {q.rate == null ? "Sin datos" : number(q.rate, 1) + " %"}
          </strong>
          <p>
            {q.valid} válidas · {q.rejected} rechazadas · {q.duplicates}{" "}
            duplicadas
          </p>
          <p className="small muted">{q.denominator}</p>
        </Panel>
      </div>
      <div className="tabs">
        {[
          "Registros analíticos",
          "Importaciones",
          "Procesamiento",
          "Actualidad",
        ].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === "Registros analíticos" && (
        <>
          <div className="quality-rules">
            {Object.entries(a.rules).map(([rule, v]) => (
              <Panel
                key={rule}
                title={
                  {
                    completeness: "Completitud",
                    validity: "Validez",
                    uniqueness: "Unicidad",
                    consistency: "Consistencia",
                  }[rule] || rule
                }
              >
                <strong className="metric-value">
                  {v.rate == null ? "Sin datos" : number(v.rate, 1) + " %"}
                </strong>
                <p>
                  {v.passed} / {v.total} registros
                </p>
              </Panel>
            ))}
          </div>
          <Panel title="Incidencias analíticas">
            {a.issues.length ? (
              <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-label="Tabla de datos desplazable"
              >
                <table>
                  <thead>
                    <tr>
                      <th>Tipo</th>
                      <th>Clave</th>
                      <th>Proyecto</th>
                      <th>Reglas afectadas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.issues.map((i, n) => (
                      <tr key={n}>
                        <td>{i.entity}</td>
                        <td>{i.key}</td>
                        <td>{i.project}</td>
                        <td>{i.fields.join(", ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>
                No se detectaron incumplimientos de las reglas evaluadas.
              </Empty>
            )}
            <p className="small muted">
              La evaluación verifica campos obligatorios, fechas e importes
              válidos, claves únicas y relaciones coherentes. No acredita
              exactitud respecto a una fuente externa.
            </p>
          </Panel>
        </>
      )}
      {tab === "Importaciones" && (
        <Panel
          title="Historial de validación"
          action={
            canExport && (
              <button className="button" disabled={busy} onClick={exportIssues}>
                Exportar incidencias
              </button>
            )
          }
        >
          <div className="quality-counts">
            <span>{q.total} filas evaluadas</span>
            <span>{q.valid} válidas</span>
            <span>{q.rejected} rechazadas</span>
            <span>{q.duplicates} duplicadas</span>
            <span>{q.warnings} advertencias no bloqueantes</span>
          </div>
          {q.issues.length ? (
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Tabla de datos desplazable"
            >
              <table>
                <thead>
                  <tr>
                    <th>Archivo</th>
                    <th>Fila</th>
                    <th>Tipo</th>
                    <th>Campos</th>
                    <th>Qué corregir</th>
                    <th>Inspección</th>
                  </tr>
                </thead>
                <tbody>
                  {q.issues.map((i, n) => (
                    <tr key={n}>
                      <td>{i.filename}</td>
                      <td>{i.row}</td>
                      <td>
                        <Status value={i.kind} />
                      </td>
                      <td>{i.fields?.join(", ") || "Consultar fila"}</td>
                      <td className="wrap-cell">{i.message}</td>
                      <td>
                        <button
                          className="button"
                          onClick={() => setSelected(i)}
                        >
                          Ver registro
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>Sin errores de importación en este alcance.</Empty>
          )}
        </Panel>
      )}
      {tab === "Procesamiento" && (
        <Panel title="Errores y controles de procesamiento">
          <p className="small muted">
            Los fallos de lectura se conservan como eventos, separados de los
            rechazos de filas y de la calidad del conjunto disponible.
          </p>
          {processing.error ? (
            <p className="error" role="alert">
              {processing.error.message}
            </p>
          ) : processing.data?.length ? (
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Tabla de datos desplazable"
            >
              <table>
                <thead>
                  <tr>
                    <th>Archivo</th>
                    <th>Fecha</th>
                    <th>Error de procesamiento</th>
                    <th>Estado HTTP</th>
                  </tr>
                </thead>
                <tbody>
                  {processing.data.map((e) => (
                    <tr key={e.id}>
                      <td>{e.filename}</td>
                      <td>{timestamp(e.created)}</td>
                      <td className="wrap-cell">{e.message}</td>
                      <td>{e.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No hay fallos de lectura registrados.</Empty>
          )}
          <h3>Rechazos de filas por fuente</h3>
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Tabla de datos desplazable"
          >
            <table>
              <thead>
                <tr>
                  <th>Fuente</th>
                  <th>Incidencias registradas</th>
                  <th>Última actividad</th>
                </tr>
              </thead>
              <tbody>
                {sources.data
                  ?.filter((s) => s.errors > 0)
                  .map((s) => (
                    <tr key={s.id}>
                      <td>{s.name}</td>
                      <td>{s.errors}</td>
                      <td>{timestamp(s.last_update)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {!sources.data?.some((s) => s.errors > 0) && (
            <Empty>No hay incidencias de carga registradas.</Empty>
          )}
        </Panel>
      )}
      {tab === "Actualidad" && (
        <Panel title="Actualidad por fuente">
          <p className="small muted">
            Se compara la última actualización real con el umbral configurado en
            Fuentes. Los cortes sintéticos futuros se etiquetan como simulación
            y no como datos observados.
          </p>
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Tabla de datos desplazable"
          >
            <table>
              <thead>
                <tr>
                  <th>Fuente</th>
                  <th>Última actualización</th>
                  <th>Corte analítico</th>
                  <th>Umbral</th>
                  <th>Actualidad</th>
                </tr>
              </thead>
              <tbody>
                {sources.data?.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>{timestamp(s.last_update)}</td>
                    <td>{dateLabel(s.reference)}</td>
                    <td>
                      {s.synthetic ? "No aplica" : s.freshness_days + " días"}
                    </td>
                    <td>
                      <Status value={s.freshness} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {selected && (
        <Modal
          title={"Registro rechazado · fila " + selected.row}
          onClose={() => setSelected(null)}
          drawer
        >
          <p className="error">{selected.message}</p>
          <dl className="definition">
            {Object.entries(selected.data).map(([k, v]) => (
              <div className="inspected-field" key={k}>
                <dt>{k}</dt>
                <dd>{String(v) || "Campo vacío"}</dd>
              </div>
            ))}
          </dl>
          <p className="small muted">
            Archivo: {selected.filename} · Lote: {selected.batch}
          </p>
        </Modal>
      )}
    </>
  );
}
