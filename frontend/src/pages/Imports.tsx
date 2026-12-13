import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Upload } from "lucide-react";
import { useState } from "react";
import { api, download, number } from "../api";
import { Empty, Panel } from "../components/ui";
interface ImportSummary {
  id: string;
  filename: string;
  created: string;
  status: string;
  valid: number;
  rejected: number;
  inserted: number;
}
interface Inspection {
  columns: string[];
  preview: Record<string, string>[];
  rows: number;
  required: string[];
  size: number;
}
interface Validation {
  warnings: number;
  warning_rows: { row: string; messages: string[] }[];
  id: string;
  valid: number;
  rejected: number;
  issues: { row: number; kind: string; message: string }[];
}
export function Imports({ notify }: { notify: (s: string) => void }) {
  const client = useQueryClient();
  const batches = useQuery({
    queryKey: ["imports"],
    queryFn: () => api<ImportSummary[]>("/imports"),
  });
  const [file, setFile] = useState<File | null>(null);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [validation, setValidation] = useState<Validation | null>(null);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const action = async (kind: "inspect" | "validate" | "confirm") => {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      if (file) form.append("file", file);
      if (kind === "inspect") {
        const result = await api<Inspection>("/imports/inspect", {
          method: "POST",
          body: form,
        });
        setInspection(result);
        setMapping(
          Object.fromEntries(
            result.required.map((k) => [
              k,
              result.columns.includes(k) ? k : "",
            ]),
          ),
        );
        setStep(1);
      }
      if (kind === "validate") {
        form.append("mapping", JSON.stringify(mapping));
        setValidation(
          await api<Validation>("/imports/validate", {
            method: "POST",
            body: form,
          }),
        );
        setStep(2);
        client.invalidateQueries({ queryKey: ["dashboard"] });
      }
      if (kind === "confirm" && validation) {
        const result = await api<{ inserted: number }>(
          "/imports/" + validation.id + "/confirm",
          { method: "POST" },
        );
        setStep(3);
        notify(result.inserted + " cortes financieros insertados");
        client.invalidateQueries();
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Panel
        title="Asistente de importación"
        action={
          <button
            className="button"
            onClick={() =>
              download("/imports/template", "ejemplo-snapshots.csv").catch(
                (e) => notify(e.message),
              )
            }
          >
            Descargar ejemplo válido
          </button>
        }
      >
        <div className="steps">
          {[
            "Archivo",
            "Vista previa y mapeo",
            "Validación y confirmación",
            "Resultado",
          ].map((s, i) => (
            <div key={s} className={i <= step ? "active" : ""}>
              <span>{i + 1}</span>
              {s}
            </div>
          ))}
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {step === 0 && (
          <>
            <label className="upload-zone">
              <Upload size={30} />
              <strong>
                {file?.name || "Selecciona un archivo CSV o Excel"}
              </strong>
              <span>Hasta 5 MB · 10.000 filas · CSV UTF-8 o XLSX</span>
              <input
                className="sr-only"
                aria-label="Seleccionar archivo de importación"
                type="file"
                accept=".csv,.xlsx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <span className="button">Seleccionar archivo</span>
            </label>
            <p className="small muted">
              Carga de cortes financieros. Los proyectos deben existir. Clave
              única: proyecto + fecha. No se sobrescriben registros.
            </p>
            <button
              className="button primary"
              disabled={!file || busy}
              onClick={() => action("inspect")}
            >
              Previsualizar archivo
            </button>
          </>
        )}
        {step === 1 && inspection && (
          <>
            <p>
              {file?.name} · {number(inspection.size / 1024, 1)} KB ·{" "}
              {inspection.rows} filas
            </p>
            <div className="mapping-grid">
              {inspection.required.map((k) => (
                <label key={k}>
                  {k}
                  <select
                    value={mapping[k]}
                    onChange={(e) =>
                      setMapping({ ...mapping, [k]: e.target.value })
                    }
                  >
                    <option value="">Seleccionar columna</option>
                    {inspection.columns.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Tabla de datos desplazable"
            >
              <table>
                <thead>
                  <tr>
                    {inspection.columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {inspection.preview.map((r, i) => (
                    <tr key={i}>
                      {inspection.columns.map((c) => (
                        <td key={c}>{r[c]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="actions">
              <button className="button" onClick={() => setStep(0)}>
                Volver
              </button>
              <button
                className="button primary"
                disabled={busy || Object.values(mapping).some((v) => !v)}
                onClick={() => action("validate")}
              >
                Validar datos
              </button>
            </div>
          </>
        )}
        {step === 2 && validation && (
          <>
            <div className="import-results">
              <div>
                <strong>{validation.valid}</strong>Filas válidas
              </div>
              <div>
                <strong>{validation.rejected}</strong>Filas rechazadas
              </div>
            </div>
            {validation.warnings > 0 && (
              <div className="warning-note" role="status">
                <strong>
                  {validation.warnings} advertencias no bloqueantes
                </strong>
                {validation.warning_rows.map((r) => (
                  <p key={r.row}>
                    {r.row}: {r.messages.join(" ")}
                  </p>
                ))}
              </div>
            )}
            {validation.issues.length > 0 && (
              <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-label="Tabla de datos desplazable"
              >
                <table>
                  <thead>
                    <tr>
                      <th>Fila</th>
                      <th>Tipo</th>
                      <th>Motivo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validation.issues.map((i) => (
                      <tr key={i.row}>
                        <td>{i.row}</td>
                        <td>{i.kind}</td>
                        <td>{i.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p>
              Al confirmar, se insertarán únicamente las filas válidas. Las
              demás quedarán registradas en Calidad de datos.
            </p>
            <div className="actions">
              <button className="button" onClick={() => setStep(1)}>
                Revisar mapeo
              </button>
              <button
                className="button primary"
                disabled={busy || validation.valid === 0}
                onClick={() => action("confirm")}
              >
                Confirmar {validation.valid} registros
              </button>
            </div>
          </>
        )}
        {step === 3 && (
          <div className="success-block">
            <CheckCircle2 size={40} />
            <h3>Importación confirmada</h3>
            <p>
              Los indicadores y las visualizaciones ya consultan los datos
              persistidos.
            </p>
            <button
              className="button"
              onClick={() => {
                setFile(null);
                setInspection(null);
                setValidation(null);
                setStep(0);
              }}
            >
              Nueva importación
            </button>
          </div>
        )}
      </Panel>
      <Panel title="Historial de importaciones">
        {!batches.data?.length ? (
          <Empty>
            Aún no hay importaciones. Puedes utilizar el archivo de ejemplo de
            la carpeta examples.
          </Empty>
        ) : (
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
                  <th>Estado</th>
                  <th>Válidas</th>
                  <th>Rechazadas</th>
                  <th>Insertadas</th>
                </tr>
              </thead>
              <tbody>
                {batches.data.map((b) => (
                  <tr key={b.id}>
                    <td>{b.filename}</td>
                    <td>{new Date(b.created).toLocaleString("es-ES")}</td>
                    <td>{b.status}</td>
                    <td>{b.valid}</td>
                    <td>{b.rejected}</td>
                    <td>{b.inserted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
