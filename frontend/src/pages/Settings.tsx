import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { api } from "../api";
import { Empty, Modal, Panel } from "../components/ui";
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
  const [section, setSection] = useState("General");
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
  const categories = [
    "General",
    "Apariencia",
    "Idioma y región",
    "Notificaciones",
    "Configuración analítica",
    "Vistas guardadas",
    "Cuenta y seguridad",
    ...(user.permissions.includes("admin") ? ["Administración"] : []),
    "Información del sistema",
  ];
  const save = async (p: Preferences) => {
    try {
      await onPreferences(p);
      notify("Preferencias guardadas");
    } catch (e) {
      notify((e as Error).message);
    }
  };
  return (
    <div className="settings-shell">
      <nav className="settings-nav" aria-label="Categorías de configuración">
        {categories.map((c) => (
          <button
            key={c}
            aria-current={section === c ? "page" : undefined}
            onClick={() => setSection(c)}
          >
            {c}
          </button>
        ))}
      </nav>
      <div className="settings-content">
        {section === "General" && (
          <Panel title="Tu espacio de trabajo">
            <dl className="definition">
              <dt>Nombre visible</dt>
              <dd>{user.name}</dd>
              <dt>Rol</dt>
              <dd>{user.role}</dd>
              <dt>Departamento</dt>
              <dd>{user.department}</dd>
            </dl>
            <p>
              Gestiona la apariencia, los avisos y los criterios analíticos
              desde las categorías de esta página.
            </p>
            <Link className="button" to="/perfil">
              Editar mi perfil
            </Link>
          </Panel>
        )}
        {section === "Apariencia" && (
          <Panel title="Apariencia">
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
                  onClick={() => save({ ...prefs, theme: value })}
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
                  save({ ...prefs, collapsed: e.target.checked })
                }
              />
              Navegación contraída
            </label>
          </Panel>
        )}
        {section === "Idioma y región" && (
          <Panel title="Idioma y región">
            <p className="small muted">
              Información de solo lectura de esta instalación.
            </p>
            <dl className="definition">
              <dt>Idioma</dt>
              <dd>Español de España</dd>
              <dt>Moneda predeterminada</dt>
              <dd>EUR</dd>
              <dt>Zona horaria</dt>
              <dd>Europe/Madrid</dd>
              <dt>Formato de fecha</dt>
              <dd>DD/MM/AAAA</dd>
              <dt>Formato horario</dt>
              <dd>24 horas</dd>
            </dl>
            <p className="small muted">
              El selector nativo de fechas utiliza la configuración regional del
              navegador. Los importes, fechas y exportaciones aplican los
              formatos de la plataforma.
            </p>
          </Panel>
        )}
        {section === "Notificaciones" && (
          <Panel title="Avisos de alertas">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={prefs.alert_notifications !== false}
                onChange={(e) =>
                  save({ ...prefs, alert_notifications: e.target.checked })
                }
              />
              Mostrar el indicador de alertas pendientes en la cabecera
            </label>
            <p className="muted">
              Las alertas permanecen disponibles en su pantalla aunque ocultes
              el aviso de la campana.
            </p>
            <Link className="button" to="/alertas">
              Consultar alertas
            </Link>
          </Panel>
        )}
        {section === "Configuración analítica" && (
          <Panel title="Umbrales analíticos personales">
            <p>
              Una alerta se activa cuando el índice queda por debajo de tu
              umbral.
            </p>
            <form
              className="form-stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                await save({
                  ...prefs,
                  cpi_threshold: Number(f.get("cpi")),
                  spi_threshold: Number(f.get("spi")),
                });
              }}
            >
              <div className="two-columns">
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
              </div>
              <button className="button primary">Guardar umbrales</button>
            </form>
          </Panel>
        )}
        {section === "Vistas guardadas" && (
          <Panel title="Vistas guardadas">
            {!prefs.saved_views.length ? (
              <Empty>Aún no has guardado ninguna vista.</Empty>
            ) : (
              prefs.saved_views.map((v, index) => (
                <div className="saved-view-row" key={index}>
                  <div>
                    <h3>{v.name}</h3>
                    <p className="small muted">
                      {v.filters.start} — {v.filters.end} ·{" "}
                      {v.filters.department || "Todos los departamentos"}
                    </p>
                  </div>
                  <button
                    className="icon-button"
                    aria-label={"Eliminar vista " + v.name}
                    onClick={() =>
                      save({
                        ...prefs,
                        saved_views: prefs.saved_views.filter(
                          (_, i) => i !== index,
                        ),
                      })
                    }
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))
            )}
          </Panel>
        )}
        {section === "Cuenta y seguridad" && (
          <Panel title="Cuenta y seguridad">
            <p>
              Consulta tus datos, gestiona tu fotografía y cambia la contraseña
              desde Mi perfil.
            </p>
            <p className="small muted">
              Las sesiones caducan a las ocho horas. Los cambios de contraseña
              cierran las demás sesiones.
            </p>
            <Link className="button" to="/perfil">
              Gestionar mi cuenta
            </Link>
          </Panel>
        )}
        {section === "Administración" && user.permissions.includes("admin") && (
          <>
            <AdminUsers notify={notify} />
            <Panel title="Permisos por rol">
              <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-label="Tabla de datos desplazable"
              >
                <table>
                  <thead>
                    <tr>
                      <th>Rol</th>
                      <th>Lectura</th>
                      <th>Importación</th>
                      <th>Exportación</th>
                      <th>Administración</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["Administrador", true, true, true],
                      ["Responsable de PMO", true, true, false],
                      ["Analista", true, true, false],
                      ["Responsable financiero", false, true, false],
                      ["Usuario de consulta", false, false, false],
                    ].map(([role, imp, exp, adm]) => (
                      <tr key={String(role)}>
                        <td>{role}</td>
                        <td>Sí</td>
                        <td>{imp ? "Sí" : "No"}</td>
                        <td>{exp ? "Sí" : "No"}</td>
                        <td>{adm ? "Sí" : "No"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="small muted">
                Matriz de solo lectura aplicada por el servidor. El perfil
                personal no permite cambiar el propio rol.
              </p>
            </Panel>
          </>
        )}
        {section === "Información del sistema" && (
          <Panel title="Información del sistema">
            {info.error ? (
              <p role="alert" className="error">
                {info.error.message}
              </p>
            ) : info.isLoading ? (
              <Empty>Cargando información…</Empty>
            ) : (
              <dl className="definition">
                <dt>Versión</dt>
                <dd>{info.data?.version}</dd>
                <dt>Persistencia</dt>
                <dd>{info.data?.database}</dd>
                <dt>Motor de cálculo</dt>
                <dd>{info.data?.calculation}</dd>
                <dt>Proyectos</dt>
                <dd>{info.data?.projects}</dd>
                <dt>Snapshots</dt>
                <dd>{info.data?.snapshots}</dd>
                <dt>Entregables</dt>
                <dd>{info.data?.activities}</dd>
              </dl>
            )}
          </Panel>
        )}
      </div>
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
      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Tabla de datos desplazable"
      >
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
