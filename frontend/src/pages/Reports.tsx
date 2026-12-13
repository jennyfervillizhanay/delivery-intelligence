import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Download, FileText } from "lucide-react";
import { useState } from "react";
import { api, dateLabel, download, money, number, timestamp } from "../api";
import { Empty, Panel } from "../components/ui";
import type { Filters } from "../types";
const types = [
  ["executive", "Ejecutivo"],
  ["financial", "Financiero"],
  ["operational", "Operativo"],
  ["projects", "Rendimiento por proyecto"],
  ["indicators", "Indicadores"],
  ["quality", "Calidad de datos"],
];
interface Preview {
  title: string;
  columns: { key: string; label: string; kind: string }[];
  rows: Record<string, string | number | null>[];
  reference: string | null;
  currency: string;
  simulation: boolean;
  filters: Filters;
}
interface Run {
  id: string;
  created: string;
  type: string;
  format: string;
  projects: number;
  bytes: number;
}
export function Reports({
  filters,
  notify,
}: {
  filters: Filters;
  notify: (s: string) => void;
}) {
  const client = useQueryClient();
  const [type, setType] = useState("executive"),
    [format, setFormat] = useState("pdf"),
    [indicators, setIndicators] = useState(["cpi", "spi", "otd"]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const queryString = new URLSearchParams({
    ...filters,
    report_type: type,
    indicators: indicators.join(","),
  }).toString();
  const preview = useQuery({
    queryKey: ["report-preview", queryString],
    queryFn: () => api<Preview>("/reports/preview?" + queryString),
  });
  const history = useQuery({
    queryKey: ["report-history"],
    queryFn: () => api<Run[]>("/reports/history"),
  });
  const generate = async () => {
    setBusy(true);
    setError("");
    try {
      await download(
        format === "zip"
          ? "/datasets/star-schema?" + new URLSearchParams({ ...filters })
          : "/reports/" + format + "?" + queryString,
        "delivery-" +
          (format === "zip" ? "modelo-dimensional" : type) +
          "." +
          format,
      );
      client.invalidateQueries({ queryKey: ["report-history"] });
      notify("Informe generado con la selección actual");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="report-workbench">
        <Panel title="Generar informe">
          <div className="form-stack">
            <label>
              Tipo de informe
              <select
                aria-label="Tipo de informe"
                disabled={format === "zip"}
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                {types.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Formato
              <select
                aria-label="Formato de exportación"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              >
                {[
                  ["pdf", "PDF"],
                  ["xlsx", "Excel XLSX"],
                  ["csv", "CSV UTF-8"],
                  ["zip", "Modelo dimensional ZIP"],
                ].map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {type === "indicators" && format !== "zip" && (
              <fieldset className="metric-selection">
                <legend>Indicadores incluidos</legend>
                {[
                  ["cpi", "CPI"],
                  ["spi", "SPI"],
                  ["pv", "PV"],
                  ["ev", "EV"],
                  ["ac", "AC"],
                  ["cv", "CV"],
                  ["sv", "SV"],
                  ["eac", "EAC"],
                  ["otd", "OTD"],
                  ["lead_time", "Tiempo total"],
                  ["cycle_time", "Tiempo de ciclo"],
                  ["throughput", "Entregas completadas"],
                ].map(([value, label]) => (
                  <label key={value}>
                    <input
                      type="checkbox"
                      checked={indicators.includes(value)}
                      onChange={(e) =>
                        setIndicators((items) =>
                          e.target.checked
                            ? [...items, value]
                            : items.filter((i) => i !== value),
                        )
                      }
                    />
                    {label}
                  </label>
                ))}
              </fieldset>
            )}
            <dl className="definition">
              <dt>Periodo operativo</dt>
              <dd>
                {dateLabel(filters.start)} — {dateLabel(filters.end)}
              </dd>
              <dt>Fecha de corte</dt>
              <dd>{dateLabel(preview.data?.reference)}</dd>
              <dt>Proyectos</dt>
              <dd>{preview.data?.rows.length ?? "…"} registros de salida</dd>
            </dl>
            <button
              className="button primary"
              disabled={
                busy ||
                preview.isLoading ||
                !!preview.error ||
                (type === "indicators" && !indicators.length)
              }
              onClick={generate}
            >
              <Download size={18} />
              {busy ? "Generando…" : "Generar y descargar"}
            </button>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </div>
        </Panel>
        <Panel
          title={
            format === "zip"
              ? "Modelo de datos para BI"
              : "Previsualización · " + (preview.data?.title || "Informe")
          }
        >
          <div className="preview-note">
            <FileText size={22} />
            <p>
              {format === "zip"
                ? "Cuatro archivos CSV: dimensiones de proyecto y fecha, hechos de rendimiento y entregas. Conserva claves y granularidad; no es un PBIX ni una integración activa con Power BI."
                : "El documento utiliza el mismo conjunto de datos y los mismos filtros que esta vista previa."}
            </p>
          </div>
          {preview.isLoading ? (
            <Empty>Preparando previsualización…</Empty>
          ) : preview.error ? (
            <p className="error" role="alert">
              {preview.error.message}
            </p>
          ) : (
            preview.data && (
              <>
                <div
                  className="table-scroll report-preview"
                  tabIndex={0}
                  role="region"
                  aria-label="Datos de la previsualización del informe"
                >
                  <table>
                    <thead>
                      <tr>
                        {preview.data.columns.map((c) => (
                          <th key={c.key}>{c.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.data.rows.slice(0, 8).map((row, i) => (
                        <tr key={i}>
                          {preview.data!.columns.map((c) => (
                            <td
                              className={c.kind !== "text" ? "numeric" : ""}
                              key={c.key}
                            >
                              {row[c.key] == null
                                ? "No disponible"
                                : c.kind === "money"
                                  ? money(
                                      Number(row[c.key]),
                                      preview.data!.currency,
                                    )
                                  : c.kind === "percent"
                                    ? number(Number(row[c.key]), 1) + " %"
                                    : c.kind === "number"
                                      ? number(Number(row[c.key]), 2)
                                      : String(row[c.key])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!preview.data.rows.length && (
                  <Empty>Sin registros ni incidencias en este alcance.</Empty>
                )}
                <p className="small muted">
                  Vista previa de hasta ocho filas. El archivo incluye todo el
                  resultado.{" "}
                  {preview.data.simulation
                    ? "Contiene datos del escenario sintético."
                    : ""}
                </p>
              </>
            )
          )}
        </Panel>
      </div>
      <Panel title="Historial de generación">
        {history.error ? (
          <p className="error" role="alert">
            {history.error.message}
          </p>
        ) : history.data?.length ? (
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Tabla de datos desplazable"
          >
            <table>
              <thead>
                <tr>
                  <th>Generado</th>
                  <th>Tipo</th>
                  <th>Formato</th>
                  <th>Proyectos</th>
                  <th>Tamaño</th>
                  <th>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {history.data.map((run) => (
                  <tr key={run.id}>
                    <td>{timestamp(run.created)}</td>
                    <td>
                      {types.find(([key]) => key === run.type)?.[1] ||
                        "Modelo dimensional"}
                    </td>
                    <td>{run.format.toUpperCase()}</td>
                    <td>{run.projects}</td>
                    <td>{number(run.bytes / 1024, 1)} KB</td>
                    <td>
                      <span className="generated-status">
                        <CheckCircle2 size={16} />
                        Generado
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No has generado informes todavía.</Empty>
        )}
      </Panel>
    </>
  );
}
