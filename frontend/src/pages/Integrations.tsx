import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Database,
  FileDown,
  FileSpreadsheet,
  Github,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, timestamp } from "../api";
import { Empty, Panel, Status } from "../components/ui";
export function Integrations({
  notify,
  isAdmin,
  canImport,
  canExport,
}: {
  notify: (s: string) => void;
  isAdmin: boolean;
  canImport: boolean;
  canExport: boolean;
}) {
  const client = useQueryClient();
  const result = useQuery({
    queryKey: ["integrations"],
    queryFn: () =>
      api<{
        github: {
          configured: boolean;
          repository: string;
          issues: number;
          last_sync: string | null;
        };
      }>("/integrations"),
  });
  const [busy, setBusy] = useState(false);
  const g = result.data?.github;
  if (result.isLoading)
    return <Empty>Cargando capacidades de integración…</Empty>;
  if (result.error)
    return (
      <div className="error" role="alert">
        {result.error.message}
        <button className="button" onClick={() => result.refetch()}>
          Reintentar
        </button>
      </div>
    );
  return (
    <div className="integrations-layout">
      <Panel title="Conexiones externas" className="integration-connection">
        <div className="integration-header">
          <Github size={36} strokeWidth={1.5} />
          <div>
            <h3>GitHub Issues</h3>
            <p className="muted">
              Sincronización de incidencias · solo lectura
            </p>
          </div>
          <Status
            value={
              g?.configured
                ? g.last_sync
                  ? "Última carga guardada"
                  : "Configurado"
                : "Sin configurar"
            }
          />
        </div>
        <dl className="definition">
          <dt>Repositorio</dt>
          <dd>{g?.repository || "No configurado"}</dd>
          <dt>Incidencias persistidas</dt>
          <dd>{g?.issues ?? 0}</dd>
          <dt>Última sincronización</dt>
          <dd>
            {g?.last_sync ? timestamp(g.last_sync) : "Sin sincronizaciones"}
          </dd>
        </dl>
        <p className="small muted">
          Se excluyen los pull requests. Las incidencias no se convierten en
          costes ni en estimaciones de esfuerzo. La fecha corresponde a la
          última sincronización guardada; no acredita conectividad en tiempo
          real.
        </p>
        {g?.configured && isAdmin ? (
          <button
            className="button primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const r = await api<{ synced: number }>(
                  "/integrations/github/sync",
                  { method: "POST" },
                );
                notify(r.synced + " incidencias sincronizadas");
                client.invalidateQueries({ queryKey: ["integrations"] });
              } catch (e) {
                notify((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Sincronizando…" : "Sincronizar incidencias"}
          </button>
        ) : (
          <p className="callout">
            {g?.configured
              ? "La sincronización requiere permisos de administración."
              : "La conexión requiere configuración del servidor por un administrador. No hay una sincronización activa."}
          </p>
        )}
        {isAdmin && !g?.configured && (
          <details className="integration-setup">
            <summary>Requisitos de configuración</summary>
            <p className="small muted">
              Define GITHUB_TOKEN y GITHUB_REPOSITORY en el entorno privado del
              servidor. El token debe permitir leer las incidencias del
              repositorio.
            </p>
          </details>
        )}
      </Panel>
      <div className="integration-files">
        <Panel title="Importación de archivos">
          <div className="integration-capability">
            <FileSpreadsheet size={28} />
            <div>
              <h3>Excel y CSV</h3>
              <p>
                Vista previa, mapeo de columnas, validación y confirmación de
                cortes financieros sin sobrescribir registros.
              </p>
            </div>
          </div>
          {canImport && (
            <Link className="button" to="/importaciones">
              <Upload size={16} />
              Abrir importaciones
            </Link>
          )}
        </Panel>
        <Panel title="Informes y exportaciones">
          <div className="integration-capability">
            <FileDown size={28} />
            <div>
              <h3>PDF, Excel y CSV</h3>
              <p>
                Informes ejecutivos, financieros, operativos, de proyectos,
                indicadores y calidad, con filtros e historial personal.
              </p>
            </div>
          </div>
          {canExport && (
            <Link className="button" to="/informes">
              Abrir informes
            </Link>
          )}
        </Panel>
      </div>
      <Panel
        title="Business Intelligence y modelo dimensional"
        className="integration-bi"
      >
        <div className="integration-capability">
          <Database size={30} />
          <div>
            <h3>Paquete de datos para Power BI</h3>
            <p>
              Exportación ZIP con dimensiones, hechos, claves y relaciones
              documentadas. Las medidas DAX están documentadas en{" "}
              <code>docs/power-bi.md</code>, dentro del proyecto.
            </p>
          </div>
        </div>
        <p className="callout">
          Intercambio de archivos disponible. No existe una conexión a Power BI
          Service, un archivo PBIX ni sincronización automática. Jira no está
          integrado.
        </p>
        {canExport && (
          <Link className="button" to="/informes">
            Configurar exportación dimensional
          </Link>
        )}
      </Panel>
    </div>
  );
}
