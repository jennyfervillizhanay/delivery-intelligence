import { Trash2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Monitor, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { api } from "../api";
import { Modal, Panel } from "../components/ui";
import type { Preferences, User } from "../types";
export function Settings({
  user,
  onPreferences,
  notify,
}: {
  user: User;
  onPreferences: (p: Preferences) => Promise<void>;
  notify: (s: string) => void;
}) {
  const info = useQuery({
    queryKey: ["system"],
    queryFn: () =>
      api<{
        version: string;
        database: string;
        projects: number;
        snapshots: number;
        activities: number;
        calculation: string;
      }>("/system"),
  });
  const prefs: Preferences = {
    theme: "system",
    collapsed: false,
    saved_views: [],
    ...user.preferences,
  };
  return (
    <div className="settings-layout">
      <Panel title="Apariencia">
        <p className="muted">
          La identidad Editorial mantiene su geometría y sus colores en ambos
          temas.
        </p>
        <div className="theme-options">
          {(
            [
              ["light", "Claro", Sun],
              ["dark", "Oscuro", Moon],
              ["system", "Sistema", Monitor],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              className={
                "theme-option " + (prefs.theme === value ? "selected" : "")
              }
              aria-pressed={prefs.theme === value}
              onClick={() =>
                onPreferences({ ...prefs, theme: value }).catch((e) =>
                  notify(e.message),
                )
              }
            >
              <Icon size={24} />
              {label}
            </button>
          ))}
        </div>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={prefs.collapsed}
            onChange={(e) =>
              onPreferences({ ...prefs, collapsed: e.target.checked })
            }
          />
          Navegación contraída
        </label>
      </Panel>
      <Panel title="Idioma y región">
        <dl className="definition">
          <dt>Idioma</dt>
          <dd>Español · España</dd>
          <dt>Moneda</dt>
          <dd>EUR · otras monedas disponibles desde los filtros</dd>
          <dt>Zona horaria</dt>
          <dd>Europe/Madrid</dd>
          <dt>Fecha y hora</dt>
          <dd>DD/MM/AAAA · 24 horas</dd>
        </dl>
      </Panel>
      <Panel title="Vistas guardadas">
        {!prefs.saved_views.length ? (
          <p className="muted">
            Aún no has guardado ninguna vista. Utiliza el marcador junto a los
            filtros analíticos.
          </p>
        ) : (
          prefs.saved_views.map((view, index) => (
            <div className="quality-row" key={index}>
              <span>{view.name}</span>
              <button
                className="icon-button"
                aria-label={"Eliminar vista " + view.name}
                onClick={async () => {
                  try {
                    await onPreferences({
                      ...prefs,
                      saved_views: prefs.saved_views.filter(
                        (_, i) => i !== index,
                      ),
                    });
                    notify("Vista eliminada");
                  } catch (e) {
                    notify((e as Error).message);
                  }
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </Panel>
      <Panel title="Cuenta y seguridad">
        <p>
          Las sesiones caducan a las ocho horas. La contraseña se almacena
          mediante Argon2id.
        </p>
        <Link className="button" to="/perfil">
          Gestionar mi perfil
        </Link>
      </Panel>
      <Panel title="Umbrales analíticos personales">
        <p className="muted">
          Las alertas se activan cuando el índice queda por debajo de tu umbral.
        </p>
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              await onPreferences({
                ...prefs,
                cpi_threshold: Number(f.get("cpi")),
                spi_threshold: Number(f.get("spi")),
              });
              notify("Umbrales guardados");
            } catch (e) {
              notify((e as Error).message);
            }
          }}
        >
          <label>
            Umbral CPI
            <input
              name="cpi"
              type="number"
              min="0.1"
              max="2"
              step="0.01"
              required
              defaultValue={prefs.cpi_threshold ?? 0.95}
            />
          </label>
          <label>
            Umbral SPI
            <input
              name="spi"
              type="number"
              min="0.1"
              max="2"
              step="0.01"
              required
              defaultValue={prefs.spi_threshold ?? 0.95}
            />
          </label>
          <button className="button primary">Guardar umbrales</button>
        </form>
      </Panel>
      <Panel title="Información del sistema">
        <dl className="definition">
          <dt>Versión</dt>
          <dd>{info.data?.version}</dd>
          <dt>Persistencia</dt>
          <dd>{info.data?.database}</dd>
          <dt>Motor analítico</dt>
          <dd>{info.data?.calculation}</dd>
          <dt>Registros</dt>
          <dd>
            {info.data?.projects} proyectos · {info.data?.snapshots} snapshots ·{" "}
            {info.data?.activities} entregables
          </dd>
        </dl>
        <p className="small muted">
          Entorno local de demostración. Las integraciones requieren
          configuración de servidor.
        </p>
      </Panel>
      {user.permissions.includes("admin") && <AdminUsers notify={notify} />}
    </div>
  );
}
function AdminUsers({ notify }: { notify: (s: string) => void }) {
  const client = useQueryClient();
  const users = useQuery({
    queryKey: ["users"],
    queryFn: () => api<User[]>("/admin/users"),
  });
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  return (
    <Panel
      title="Administración de usuarios"
      action={
        <button className="button" onClick={() => setOpen(true)}>
          Crear usuario
        </button>
      }
    >
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol</th>
            </tr>
          </thead>
          <tbody>
            {users.data?.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && (
        <Modal title="Crear usuario" onClose={() => setOpen(false)}>
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = Object.fromEntries(new FormData(e.currentTarget));
              const schema = z.object({
                name: z.string().min(2),
                email: z.email(),
                password: z.string().min(14),
                role: z.string(),
              });
              if (!schema.safeParse(form).success) {
                setError(
                  "Revisa el correo y la contraseña (mínimo 14 caracteres).",
                );
                return;
              }
              try {
                await api("/admin/users", {
                  method: "POST",
                  body: JSON.stringify(form),
                });
                client.invalidateQueries({ queryKey: ["users"] });
                setOpen(false);
                notify("Usuario creado");
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <label>
              Nombre
              <input name="name" required minLength={2} />
            </label>
            <label>
              Correo
              <input name="email" type="email" required />
            </label>
            <label>
              Rol
              <select name="role">
                {[
                  "Usuario de consulta",
                  "Analista",
                  "Responsable financiero",
                  "Responsable de PMO",
                  "Administrador",
                ].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Contraseña inicial
              <input
                name="password"
                type="password"
                required
                minLength={14}
                autoComplete="new-password"
              />
            </label>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button className="button primary">Crear usuario</button>
          </form>
        </Modal>
      )}
    </Panel>
  );
}
