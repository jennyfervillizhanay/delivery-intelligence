import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Database,
  FileSpreadsheet,
  GitBranch,
  Search,
  Settings2,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, dateLabel, number, timestamp } from "../api";
import { Empty, Modal, Panel, Status } from "../components/ui";
import type { Source } from "../types";
export function Sources({
  notify,
  isAdmin,
}: {
  notify: (s: string) => void;
  isAdmin: boolean;
}) {
  const client = useQueryClient(),
    query = useQuery({
      queryKey: ["sources"],
      queryFn: () => api<Source[]>("/sources"),
    });
  const [selected, setSelected] = useState<Source | null>(null),
    [detail, setDetail] = useState<Source | null>(null),
    [search, setSearch] = useState(""),
    [error, setError] = useState("");
  const open = async (source: Source) => {
    try {
      setDetail(await api<Source>("/sources/" + encodeURIComponent(source.id)));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  if (query.isLoading) return <Empty>Cargando fuentes registradas…</Empty>;
  if (query.error)
    return (
      <div className="error" role="alert">
        {query.error.message}
        <button className="button" onClick={() => query.refetch()}>
          Reintentar
        </button>
      </div>
    );
  const rows = query.data || [];
  return (
    <>
      <div className="source-summary">
        {[
          ["Fuentes registradas", rows.length],
          ["Registros persistidos", rows.reduce((n, s) => n + s.records, 0)],
          ["Incidencias de carga", rows.reduce((n, s) => n + s.errors, 0)],
          [
            "Fuentes desactualizadas",
            rows.filter((s) => s.freshness === "Desactualizada").length,
          ],
        ].map(([label, value]) => (
          <Panel key={label} title={String(label)}>
            <strong className="metric-value">{number(Number(value), 0)}</strong>
          </Panel>
        ))}
      </div>
      <Panel
        title="Registro de fuentes"
        action={
          <label className="input-icon">
            <Search size={17} />
            <input
              aria-label="Buscar fuentes"
              placeholder="Nombre, tipo o estado…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        }
      >
        <div className="source-list">
          {rows
            .filter((s) =>
              (s.name + s.kind + s.status)
                .toLocaleLowerCase()
                .includes(search.toLocaleLowerCase()),
            )
            .map((s) => (
              <article className="source-item" key={s.id}>
                <div className="source-icon">
                  {s.kind === "GitHub" ? (
                    <GitBranch size={24} />
                  ) : s.kind === "Archivo" ? (
                    <FileSpreadsheet size={24} />
                  ) : (
                    <Database size={24} />
                  )}
                </div>
                <div className="source-description">
                  <h3>{s.name}</h3>
                  <span className="technical-id">{s.id}</span>
                  <div className="source-meta">
                    <Status value={s.status} />
                    <span>{number(s.records, 0)} registros</span>
                    <span>{s.kind}</span>
                    {s.synthetic && <span>Datos sintéticos</span>}
                  </div>
                  <p className="small muted">
                    Última actualización: {timestamp(s.last_update)} ·{" "}
                    {s.freshness}
                  </p>
                </div>
                <div className="source-actions">
                  <button className="button" onClick={() => open(s)}>
                    Inspeccionar
                  </button>
                  {isAdmin && (
                    <button
                      className="icon-button"
                      aria-label={"Configurar " + s.name}
                      onClick={() => setSelected(s)}
                    >
                      <Settings2 size={18} />
                    </button>
                  )}
                </div>
              </article>
            ))}
        </div>
        {!rows.length && <Empty>No existen fuentes registradas.</Empty>}
      </Panel>
      <Panel title="Incorporar datos">
        <div className="two-columns">
          <div className="connector-option">
            <FileSpreadsheet size={25} />
            <h3>Archivos CSV y Excel</h3>
            <p>
              Previsualiza, mapea y valida cortes financieros antes de
              incorporarlos.
            </p>
            <Link className="button" to="/importaciones">
              Abrir importador
            </Link>
          </div>
          <div className="connector-option">
            <GitBranch size={25} />
            <h3>GitHub Issues</h3>
            <p>
              Consulta el estado real de la configuración y sincroniza con
              acceso autorizado.
            </p>
            <Link className="button" to="/integraciones">
              Gestionar integración
            </Link>
          </div>
        </div>
      </Panel>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {selected && (
        <Modal
          title={"Configurar " + selected.name}
          onClose={() => setSelected(null)}
        >
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              try {
                await api("/sources/" + encodeURIComponent(selected.id), {
                  method: "PATCH",
                  body: JSON.stringify({
                    name: f.get("name"),
                    freshness_days: Number(f.get("days")),
                  }),
                });
                setSelected(null);
                client.invalidateQueries({ queryKey: ["sources"] });
                client.invalidateQueries({ queryKey: ["catalog"] });
                notify("Fuente guardada");
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <label>
              Nombre de la fuente
              <input
                name="name"
                required
                minLength={2}
                maxLength={160}
                defaultValue={selected.name}
              />
            </label>
            <label>
              Umbral de actualidad (días)
              <input
                name="days"
                type="number"
                min="1"
                max="365"
                required
                defaultValue={Math.max(1, selected.freshness_days)}
                readOnly={selected.synthetic}
              />
            </label>
            {selected.synthetic && (
              <p className="small muted">
                La fuente sintética se identifica como escenario simulado y no
                se evalúa mediante un SLA operativo.
              </p>
            )}
            <button className="button primary">Guardar fuente</button>
          </form>
        </Modal>
      )}
      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)} drawer>
          <dl className="definition">
            <dt>Identificador</dt>
            <dd className="technical-id">{detail.id}</dd>
            <dt>Procedencia</dt>
            <dd>{detail.origin || "Sin configurar"}</dd>
            <dt>Incorporación</dt>
            <dd>{timestamp(detail.created)}</dd>
            <dt>Última actualización</dt>
            <dd>{timestamp(detail.last_update)}</dd>
            <dt>Fecha del registro</dt>
            <dd>{dateLabel(detail.reference)}</dd>
            <dt>Estado</dt>
            <dd>{detail.status}</dd>
            <dt>Registros</dt>
            <dd>{number(detail.records, 0)}</dd>
            <dt>Incidencias</dt>
            <dd>{detail.errors}</dd>
          </dl>
          <h3>Actividad registrada</h3>
          {detail.history?.length ? (
            <ul>
              {detail.history.map((h, i) => (
                <li key={i}>
                  {h.action} · {timestamp(h.date)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Sin eventos adicionales registrados.</p>
          )}
          <details>
            <summary>Inspector técnico</summary>
            {Object.entries(detail.technical || {}).map(([k, v]) => (
              <p className="small" key={k}>
                {k}: {v}
              </p>
            ))}
          </details>
          {!!detail.issues?.length && (
            <Link className="button" to="/calidad">
              Revisar incidencias de calidad
            </Link>
          )}
        </Modal>
      )}
    </>
  );
}
