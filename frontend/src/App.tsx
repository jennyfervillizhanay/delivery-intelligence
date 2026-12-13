import { ExecutiveOverview } from "./components/ExecutiveOverview";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bell,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Coins,
  Database,
  FileText,
  Folder,
  Home,
  Layers,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  TrendingUp,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { ApiError, api, dateLabel, setCsrf } from "./api";
import { Alerts, Financial, Operational } from "./components/analytics";
import { EVMChart } from "./components/charts";
import { FiltersBar } from "./components/FiltersBar";
import { Login } from "./components/Login";
import ProjectTable from "./components/ProjectTable";
import { Empty, Modal, Panel } from "./components/ui";
import {
  Imports,
  Indicators,
  Integrations,
  ProfilePage,
  ProjectDetail,
  Quality,
  Reports,
  Settings,
  Sources,
  indicatorDefinitions,
} from "./pages";
import { ProjectDirectory } from "./pages/ProjectDirectory";
import type { Catalog, Dashboard, Filters, Preferences, User } from "./types";
import { defaultFilters } from "./types";
const groups: { name: string; items: [string, string, LucideIcon][] }[] = [
  {
    name: "Análisis y rendimiento",
    items: [
      ["/", "Visión general", Home],
      ["/portafolio", "Portafolio", Layers],
      ["/proyectos", "Proyectos", Folder],
      ["/indicadores", "Indicadores", ChartNoAxesCombined],
      ["/analisis-financiero", "Análisis financiero", Coins],
      ["/analisis-operativo", "Análisis operativo", Activity],
      ["/tendencias", "Tendencias", TrendingUp],
    ],
  },
  {
    name: "Gestión de datos",
    items: [
      ["/fuentes", "Fuentes de datos", Database],
      ["/importaciones", "Importaciones", Upload],
      ["/calidad", "Calidad de datos", ShieldCheck],
      ["/integraciones", "Integraciones", Plug],
    ],
  },
  { name: "Informes", items: [["/informes", "Informes", FileText]] },
  {
    name: "Administración",
    items: [["/configuracion", "Configuración", SettingsIcon]],
  },
];
const descriptions: Record<string, string> = {
  "/": "Rendimiento del portafolio, avance de proyectos y estado financiero.",
  "/portafolio": "Una visión comparativa del rendimiento de cada inversión.",
  "/proyectos":
    "Consulta la ficha analítica y la trazabilidad de cada proyecto.",
  "/indicadores":
    "Fórmulas transparentes, datos comparables y contexto para decidir.",
  "/analisis-financiero":
    "Valor ganado, control presupuestario y estimaciones al finalizar.",
  "/analisis-operativo":
    "Entregas, cumplimiento de hitos y tiempos de ejecución.",
  "/tendencias": "Evolución mensual de los valores acumulados del portafolio.",
  "/importaciones":
    "Carga, valida y consolida cortes financieros con trazabilidad de origen.",
  "/calidad": "Conoce la fiabilidad y las limitaciones de tus datos.",
  "/fuentes": "Origen, procedencia y disponibilidad de la información.",
  "/integraciones":
    "Conexiones, intercambio de archivos y capacidades de Business Intelligence.",
  "/informes": "Convierte la selección actual en documentos para compartir.",
  "/configuracion":
    "Personaliza tu espacio y consulta la configuración del sistema.",
  "/perfil": "Gestiona tu información y la seguridad de tu cuenta.",
  "/alertas": "Desviaciones que requieren revisión y seguimiento.",
};

function Analytic({
  data,
  error,
  loading,
  retry,
  children,
}: {
  data?: Dashboard;
  error: Error | null;
  loading: boolean;
  retry: () => void;
  children: (d: Dashboard) => ReactNode;
}) {
  if (error)
    return (
      <div className="error" role="alert">
        {error.message}
        <button className="button" onClick={retry}>
          Reintentar
        </button>
      </div>
    );
  if (loading || !data)
    return (
      <div className="skeleton-grid" role="status" aria-label="Cargando datos">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton" />
        ))}
      </div>
    );
  return <>{children(data)}</>;
}
export default function App() {
  const client = useQueryClient(),
    navigate = useNavigate(),
    location = useLocation();
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true),
    [initialError, setInitialError] = useState(""),
    [authAttempt, setAuthAttempt] = useState(0),
    [notice, setNotice] = useState("");
  const [filters, setFilters] = useState<Filters>(defaultFilters),
    [mobile, setMobile] = useState(false),
    [userMenu, setUserMenu] = useState(false),
    [searchOpen, setSearchOpen] = useState(false),
    [search, setSearch] = useState(""),
    [saveView, setSaveView] = useState(false),
    [viewName, setViewName] = useState(""),
    [toast, setToast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = (message: string) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 5000);
  };
  useEffect(() => {
    setLoading(true);
    setInitialError("");
    api<{ user: User; csrf: string }>("/auth/me")
      .then((r) => {
        setCsrf(r.csrf);
        setUser(r.user);
      })
      .catch((e) => {
        if (!(e instanceof ApiError) || e.status !== 401)
          setInitialError(e.message);
      })
      .finally(() => setLoading(false));
  }, [authAttempt]);
  useEffect(() => {
    const theme =
      user?.preferences.theme || localStorage.getItem("di-theme") || "system";
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      (document.documentElement.dataset.theme =
        theme === "system" ? (media.matches ? "dark" : "light") : theme);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [user?.preferences.theme]);
  useEffect(() => {
    const expired = () => {
      setUser(null);
      client.clear();
      setNotice("La sesión ha caducado. Inicia sesión para continuar.");
    };
    window.addEventListener("delivery-session-expired", expired);
    return () =>
      window.removeEventListener("delivery-session-expired", expired);
  }, [client]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setUserMenu(false);
        setMobile(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    setMobile(false);
    setUserMenu(false);
    document
      .querySelector<HTMLElement>("main h1")
      ?.focus({ preventScroll: true });
  }, [location.pathname]);
  const analytical =
    [
      "/",
      "/portafolio",
      "/proyectos",
      "/indicadores",
      "/analisis-financiero",
      "/analisis-operativo",
      "/tendencias",
      "/informes",
      "/alertas",
      "/calidad",
    ].includes(location.pathname) ||
    location.pathname.startsWith("/proyectos/");
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api<Catalog>("/catalog"),
    enabled: !!user,
  });
  const routeProject = location.pathname.startsWith("/proyectos/")
    ? decodeURIComponent(location.pathname.split("/").at(-1) || "")
    : "";
  const effectiveFilters = routeProject
    ? { ...filters, project: routeProject }
    : filters;
  const dashboard = useQuery({
    queryKey: ["dashboard", effectiveFilters],
    queryFn: () =>
      api<Dashboard>(
        "/dashboard?" + new URLSearchParams({ ...effectiveFilters }),
      ),
    enabled: !!user && analytical,
  });
  const data = dashboard.data,
    prefs: Preferences = {
      theme: "system",
      collapsed: false,
      saved_views: [],
      ...user?.preferences,
    };
  const onPreferences = async (p: Preferences) => {
    const u = await api<User>("/preferences", {
      method: "PATCH",
      body: JSON.stringify(p),
    });
    localStorage.setItem("di-theme", p.theme);
    setUser(u);
    client.invalidateQueries({ queryKey: ["dashboard"] });
  };
  if (loading)
    return (
      <div className="app-loading">
        <img
          className="brand-symbol-light"
          src="/brand/symbol-light.svg"
          alt=""
        />
        <img
          className="brand-symbol-dark"
          src="/brand/symbol-dark.svg"
          alt=""
        />
        Cargando Delivery Intelligence…
      </div>
    );
  if (initialError && !user)
    return (
      <main className="login-page">
        <div className="login-form">
          <h1>Conexión no disponible</h1>
          <p role="alert">{initialError}</p>
          <button
            className="button primary"
            onClick={() => setAuthAttempt((v) => v + 1)}
          >
            Reintentar conexión
          </button>
        </div>
      </main>
    );
  if (!user)
    return (
      <>
        {notice && (
          <p className="session-notice" role="status">
            {notice}
          </p>
        )}
        <Login
          onLogin={(u) => {
            setNotice("");
            setUser(u);
            client.clear();
          }}
        />
      </>
    );
  const can = (permission: string) => user.permissions.includes(permission);
  const flat = groups
    .flatMap((g) => g.items)
    .filter(([path]) => path !== "/importaciones" || can("import"))
    .filter(([path]) => path !== "/informes" || can("export"));
  const title =
    flat.find(([path]) => path === location.pathname)?.[1] ||
    (location.pathname.startsWith("/proyectos/")
      ? "Ficha de proyecto"
      : location.pathname === "/perfil"
        ? "Mi perfil"
        : location.pathname === "/alertas"
          ? "Alertas y eventos"
          : "Página no encontrada");
  const view = (render: (d: Dashboard) => ReactNode) => (
    <Analytic
      data={data}
      error={dashboard.error}
      loading={dashboard.isLoading}
      retry={() => dashboard.refetch()}
    >
      {render}
    </Analytic>
  );
  return (
    <div
      className={
        "app " +
        (prefs.collapsed ? "collapsed " : "") +
        (mobile ? "mobile-open" : "")
      }
    >
      <a className="skip-link" href="#main">
        Ir al contenido
      </a>
      {mobile && (
        <button
          className="sidebar-backdrop"
          onClick={() => setMobile(false)}
          aria-label="Cerrar navegación"
        />
      )}
      <aside className="sidebar">
        <div className="brand">
          <img
            className="brand-symbol-light"
            src="/brand/symbol-light.svg"
            alt=""
          />
          <img
            className="brand-symbol-dark"
            src="/brand/symbol-dark.svg"
            alt=""
          />
          <span>
            Delivery
            <br />
            Intelligence
          </span>
          <button
            className="collapse-button icon-button"
            aria-label={
              prefs.collapsed ? "Expandir navegación" : "Contraer navegación"
            }
            onClick={() =>
              onPreferences({ ...prefs, collapsed: !prefs.collapsed }).catch(
                (e) => notify(e.message),
              )
            }
          >
            {prefs.collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>
        </div>
        <nav aria-label="Navegación principal">
          {groups.map((g) => (
            <div className="nav-group" key={g.name}>
              <p>{g.name}</p>
              {g.items
                .filter(([path]) => flat.some(([visible]) => visible === path))
                .map(([path, label, Icon]) => (
                  <NavLink
                    key={path}
                    to={path}
                    end={path === "/"}
                    title={prefs.collapsed ? label : undefined}
                    aria-label={label}
                  >
                    <Icon size={20} strokeWidth={1.6} />
                    <span>{label}</span>
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="workspace" inert={mobile}>
        <header className="topbar">
          <button
            className="icon-button mobile-toggle"
            aria-label="Abrir navegación"
            onClick={() => setMobile(true)}
          >
            <Menu size={22} />
          </button>
          <button
            aria-label="Buscar proyectos, indicadores o informes…"
            className="global-search"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={20} />
            <span>Buscar proyectos, indicadores o informes…</span>
            <kbd>⌘ K</kbd>
          </button>
          <div className="topbar-actions">
            <Link
              className="icon-button notification"
              to="/alertas"
              aria-label="Consultar notificaciones"
            >
              <Bell size={21} />
              {prefs.alert_notifications !== false &&
                data?.alerts.some((a) => !a.acknowledged) && <i />}
            </Link>
            <span className="topbar-divider" />
            <div className="popover-anchor">
              <button
                className="user-button"
                aria-label="Menú de usuario"
                onClick={() => setUserMenu(!userMenu)}
                aria-expanded={userMenu}
              >
                {user.photo ? (
                  <img src={user.photo} alt="" />
                ) : (
                  <span className="avatar">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                )}
                <span className="user-text">
                  <b>{user.name}</b>
                  <small>{user.role}</small>
                </span>
                <ChevronDown size={16} />
              </button>
              {userMenu && (
                <>
                  <button
                    className="popover-dismiss"
                    aria-label="Cerrar menú de usuario"
                    onClick={() => setUserMenu(false)}
                  />
                  <div className="popover user-menu">
                    <Link to="/perfil">
                      <UserRound size={17} />
                      Mi perfil
                    </Link>
                    <Link to="/configuracion">
                      <SettingsIcon size={17} />
                      Configuración
                    </Link>
                    <hr />
                    <button
                      onClick={async () => {
                        try {
                          await api("/auth/logout", { method: "POST" });
                          setUser(null);
                          client.clear();
                          navigate("/");
                        } catch (e) {
                          notify((e as Error).message);
                        }
                      }}
                    >
                      <LogOut size={17} />
                      Cerrar sesión
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main id="main">
          <div className="page-heading">
            <div>
              <h1 tabIndex={-1}>{title}</h1>
              <p>
                {descriptions[location.pathname] ||
                  "Análisis del rendimiento y trazabilidad del proyecto."}
              </p>
            </div>
            {analytical && data?.reference && (
              <div className="reference">
                <span className="small muted">
                  {data.reference_simulation
                    ? "Corte simulado"
                    : "Corte analítico"}
                </span>
                <strong>{dateLabel(data.reference)}</strong>
              </div>
            )}
          </div>
          {analytical && (
            <>
              <FiltersBar
                canExport={can("export") && location.pathname !== "/informes"}
                lockedProject={routeProject || undefined}
                filters={filters}
                setFilters={setFilters}
                catalog={catalog.data}
                preferences={prefs}
                onSave={() => setSaveView(true)}
              />
              {data && (data.simulation || data.future_reference) && (
                <p
                  className="simulation-note"
                  role="note"
                  aria-label="Procedencia y fecha de los datos"
                >
                  <strong>
                    {data.simulation
                      ? "Datos sintéticos · demostración."
                      : "Corte con fecha futura."}
                  </strong>
                  <span>Fecha actual: {dateLabel(data.current_date)}.</span>
                  {data.simulation && data.future_reference && (
                    <span>
                      {data.reference_simulation
                        ? "Corte simulado posterior a hoy."
                        : "Corte analítico posterior a hoy."}
                    </span>
                  )}
                </p>
              )}
            </>
          )}
          <Routes>
            <Route
              path="/"
              element={view((d) => (
                <ExecutiveOverview data={d} setFilters={setFilters} />
              ))}
            />
            <Route
              path="/portafolio"
              element={view((d) => (
                <Panel title="Comparativa de inversiones">
                  <ProjectTable
                    projects={d.projects}
                    canExport={can("export")}
                    filters={filters}
                  />
                </Panel>
              ))}
            />
            <Route
              path="/proyectos"
              element={view((d) => (
                <ProjectDirectory data={d} />
              ))}
            />
            <Route
              path="/proyectos/:id"
              element={
                <ProjectDetail filters={filters} canExport={can("export")} />
              }
            />
            <Route
              path="/indicadores"
              element={view((d) => (
                <Indicators data={d} />
              ))}
            />
            <Route
              path="/analisis-financiero"
              element={view((d) => (
                <Financial data={d} />
              ))}
            />
            <Route
              path="/analisis-operativo"
              element={view((d) => (
                <Operational data={d} />
              ))}
            />
            <Route
              path="/tendencias"
              element={view((d) => (
                <>
                  <EVMChart history={d.history} currency={d.currency} />
                  <Panel title="Líneas base y comparabilidad">
                    <p>{d.baseline_note}</p>
                    <p className="small muted">
                      La vista periódica utiliza los acumulados anteriores al
                      inicio. Si no existe un punto de comparación conocido, el
                      intervalo queda sin datos.
                    </p>
                  </Panel>
                </>
              ))}
            />
            <Route
              path="/fuentes"
              element={<Sources notify={notify} isAdmin={can("admin")} />}
            />
            <Route
              path="/importaciones"
              element={
                can("import") ? (
                  <Imports notify={notify} />
                ) : (
                  <Empty>Tu rol no permite importar datos.</Empty>
                )
              }
            />
            <Route
              path="/calidad"
              element={view((d) => (
                <Quality data={d} canExport={can("export")} />
              ))}
            />
            <Route
              path="/integraciones"
              element={
                <Integrations
                  notify={notify}
                  isAdmin={can("admin")}
                  canImport={can("import")}
                  canExport={can("export")}
                />
              }
            />
            <Route
              path="/informes"
              element={
                can("export") ? (
                  <Reports filters={filters} notify={notify} />
                ) : (
                  <Empty>Tu rol no permite exportar informes.</Empty>
                )
              }
            />
            <Route
              path="/perfil"
              element={
                <ProfilePage user={user} onUpdate={setUser} notify={notify} />
              }
            />
            <Route
              path="/configuracion"
              element={
                <Settings
                  user={user}
                  onPreferences={onPreferences}
                  notify={notify}
                />
              }
            />
            <Route
              path="/alertas"
              element={view((d) => (
                <Alerts data={d} full />
              ))}
            />
            <Route
              path="*"
              element={
                <Empty>
                  Página no encontrada. <Link to="/">Volver al inicio</Link>
                </Empty>
              }
            />
          </Routes>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
          <button
            className="icon-button"
            aria-label="Cerrar aviso"
            onClick={() => setToast("")}
          >
            <X size={17} />
          </button>
        </div>
      )}
      {saveView && (
        <Modal
          title="Guardar vista analítica"
          onClose={() => setSaveView(false)}
        >
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await onPreferences({
                  ...prefs,
                  saved_views: [
                    ...prefs.saved_views,
                    { name: viewName, filters },
                  ],
                });
                setSaveView(false);
                setViewName("");
                notify("Vista guardada");
              } catch (e) {
                notify((e as Error).message);
              }
            }}
          >
            <label>
              Nombre de la vista
              <input
                autoFocus
                required
                maxLength={70}
                value={viewName}
                onChange={(e) => setViewName(e.target.value)}
              />
            </label>
            <button className="button primary">Guardar filtros actuales</button>
          </form>
        </Modal>
      )}
      {searchOpen && (
        <Modal
          title="Buscar en Delivery Intelligence"
          onClose={() => setSearchOpen(false)}
        >
          <label className="input-icon command-input">
            <Search size={20} />
            <input
              autoFocus
              aria-label="Búsqueda global"
              placeholder="Proyecto, indicador, módulo…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="command-results">
            {[
              ...flat.map(([path, label]) => ({ path, label, kind: "Módulo" })),
              ...(catalog.data?.projects || []).map((p) => ({
                path: "/proyectos/" + p.id,
                label: p.name,
                kind: "Proyecto",
              })),
              ...indicatorDefinitions.map((d) => ({
                path: "/indicadores",
                label: d[1] + " · " + d[2],
                kind: "Indicador",
              })),
            ]
              .filter((i) =>
                i.label
                  .toLocaleLowerCase()
                  .includes(search.toLocaleLowerCase()),
              )
              .slice(0, 12)
              .map((i, n) => (
                <button
                  key={n}
                  onClick={() => {
                    navigate(i.path);
                    setSearchOpen(false);
                    setSearch("");
                  }}
                >
                  <span>{i.label}</span>
                  <small>{i.kind}</small>
                </button>
              ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
