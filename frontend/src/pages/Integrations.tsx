import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GitBranch } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { Panel, Status } from "../components/ui";
export function Integrations({
  notify,
  isAdmin,
}: {
  notify: (s: string) => void;
  isAdmin: boolean;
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
  return (
    <Panel title="GitHub Issues">
      <div className="integration-header">
        <GitBranch size={36} />
        <div>
          <h3>Sincronización de incidencias · solo lectura</h3>
          <p className="muted">
            Los pull requests se excluyen. No se atribuyen costes ni esfuerzo a
            las incidencias.
          </p>
        </div>
        <Status value={g?.configured ? "Configurado" : "Sin configurar"} />
      </div>
      <dl className="definition">
        <dt>Repositorio</dt>
        <dd>{g?.repository || "No configurado"}</dd>
        <dt>Incidencias persistidas</dt>
        <dd>{g?.issues ?? 0}</dd>
        <dt>Última sincronización</dt>
        <dd>
          {g?.last_sync
            ? new Date(g.last_sync).toLocaleString("es-ES")
            : "Sin sincronizaciones"}
        </dd>
      </dl>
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
              client.invalidateQueries();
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
          Configura GITHUB_TOKEN y GITHUB_REPOSITORY en el entorno del servidor
          para habilitar la sincronización. No introduzcas tokens en la
          interfaz.
        </p>
      )}
    </Panel>
  );
}
