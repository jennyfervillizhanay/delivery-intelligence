import { Download, FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { Panel } from "../components/ui";
import type { Filters } from "../types";
export function Reports({
  filters,
  notify,
}: {
  filters: Filters;
  notify: (s: string) => void;
}) {
  const [busy, setBusy] = useState("");
  async function download(format: string) {
    setBusy(format);
    try {
      const response = await fetch(
        (format === "zip"
          ? "/api/datasets/star-schema"
          : "/api/reports/" + format) +
          "?" +
          new URLSearchParams({ ...filters }),
      );
      if (!response.ok)
        throw new Error(
          "No se pudo generar el informe. Comprueba los permisos.",
        );
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "delivery-intelligence." + format;
      a.click();
      URL.revokeObjectURL(url);
      notify("Informe " + format.toUpperCase() + " generado");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  return (
    <Panel title="Informe ejecutivo de la selección">
      <p>
        El informe utiliza los filtros activos, la misma fecha de corte y los
        mismos cálculos del dashboard.
      </p>
      <div className="report-grid">
        {[
          [
            "pdf",
            "PDF ejecutivo",
            "Documento paginado con resumen, tabla de portafolio y criterios de cálculo.",
          ],
          [
            "xlsx",
            "Libro Excel",
            "Resumen, portafolio, históricos y diccionario de fórmulas. Incluye tabla estructurada y gráfico.",
          ],
          [
            "zip",
            "Modelo dimensional",
            "Paquete ZIP con dimensiones de proyecto y fecha, hechos de rendimiento y entregas para consumo en Power BI.",
          ],
          [
            "csv",
            "Datos CSV",
            "Intercambio UTF-8 con cantidades numéricas y protección frente a inyección de fórmulas.",
          ],
        ].map(([format, title, text]) => (
          <div className="report-card" key={format}>
            <FileSpreadsheet size={28} />
            <h3>{title}</h3>
            <p className="muted">{text}</p>
            <button
              className="button primary"
              disabled={!!busy}
              onClick={() => download(format)}
            >
              <Download size={16} />
              {busy === format
                ? "Generando…"
                : "Descargar " + format.toUpperCase()}
            </button>
          </div>
        ))}
      </div>
    </Panel>
  );
}
