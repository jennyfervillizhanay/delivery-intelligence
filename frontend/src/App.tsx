import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { LucideIcon } from "lucide-react";
import {
  NavLink,
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Home,
  Layers,
  Folder,
  ChartNoAxesCombined,
  TrendingUp,
  Coins,
  Activity,
  Database,
  Upload,
  ShieldCheck,
  Plug,
  FileText,
  Settings as SettingsIcon,
  Search,
  Bell,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  LogOut,
  UserRound,
  X,
  Menu,
  Eye,
  EyeOff,
  Bookmark,
  Check,
} from "lucide-react";
import { api, setCsrf, ApiError, dateLabel } from "./api";
import type { Catalog, Dashboard, Filters, Preferences, User } from "./types";
import { defaultFilters } from "./types";
import { Panel, Modal, Empty } from "./components/ui";
import {
  Executive,
  Financial,
  Operational,
  Alerts,
} from "./components/analytics";
import { EVMChart } from "./components/charts";
import ProjectTable from "./components/ProjectTable";
import {
  Indicators,
  Imports,
  Quality,
  Reports,
  Integrations,
  Sources,
  ProfilePage,
  Settings,
  ProjectDetail,
  indicatorDefinitions,
} from "./pages";
const groups: { name: string; items: [string, string, LucideIcon][] }[] = [
  {
    name: "Inteligencia de negocio",
    items: [
      ["/", "Vista ejecutiva", Home],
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
  { name: "Reporting", items: [["/informes", "Informes", FileText]] },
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
    "Carga, valida y consolida snapshots con trazabilidad de origen.",
  "/calidad": "Conoce la fiabilidad y las limitaciones de tus datos.",
  "/fuentes": "Origen, procedencia y disponibilidad de la información.",
  "/integraciones": "Conecta fuentes externas mediante acceso autorizado.",
  "/informes": "Convierte la selección actual en documentos para compartir.",
  "/configuracion":
    "Personaliza tu espacio y consulta la configuración del sistema.",
  "/perfil": "Gestiona tu información y la seguridad de tu cuenta.",
  "/alertas": "Desviaciones que requieren revisión y seguimiento.",
};
function Login({ onLogin }: { onLogin: (u: User) => void }) {
  const [email, setEmail] = useState("admin@delivery.local");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api<{ user: User; csrf: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setCsrf(result.csrf);
      onLogin(result.user);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <div className="login-ambient" />
      <div className="login-form">
        <div className="login-brand">
          <img src="/brand/symbol.svg" alt="" />
          <h1>Delivery Intelligence</h1>
        </div>
        <h2>Accede a tu espacio</h2>
        <p className="muted">Introduce tus credenciales para continuar.</p>
        <form className="form-stack" onSubmit={submit}>
          <label>
            Correo electrónico
            <input
              autoComplete="username"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Contraseña
            <div className="password-field">
              <input
                autoComplete="current-password"
                type={show ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="icon-button"
                onClick={() => setShow(!show)}
                aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary" disabled={busy}>
            {busy ? "Verificando…" : "Iniciar sesión"}
          </button>
        </form>
        <p className="login-foot">Instalación local · Acceso protegido</p>
      </div>
    </main>
  );
}
export default function App() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [advanced, setAdvanced] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [userMenu, setUserMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [saveView, setSaveView] = useState(false);
  const [viewName, setViewName] = useState("");
  const notify = (s: string) => {
    setToast(s);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 5000);
  };
  useEffect(() => {
    api<{ user: User; csrf: string }>("/auth/me")
      .then((r) => {
        setCsrf(r.csrf);
        setUser(r.user);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    const theme =
      user?.preferences.theme || localStorage.getItem("di-theme") || "system";
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      (document.documentElement.dataset.theme =
        theme === "system" ? (media.matches ? "dark" : "light") : theme);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [user?.preferences.theme]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setUserMenu(false);
        setAdvanced(false);
        setMobile(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    setMobile(false);
    setUserMenu(false);
    setAdvanced(false);
  }, [location.pathname]);
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: () => api<Catalog>("/catalog"),
    enabled: !!user,
  });
  const dashboard = useQuery({
    queryKey: ["dashboard", filters],
    queryFn: () =>
      api<Dashboard>("/dashboard?" + new URLSearchParams({ ...filters })),
    enabled: !!user,
  });
  useEffect(() => {
    if (dashboard.error instanceof ApiError && dashboard.error.status === 401) {
      setUser(null);
      client.clear();
    }
  }, [dashboard.error, client]);
  const onPreferences = async (p: Preferences) => {
    const u = await api<User>("/preferences", {
      method: "PATCH",
      body: JSON.stringify(p),
    });
    localStorage.setItem("di-theme", p.theme);
    setUser(u);
    client.invalidateQueries({ queryKey: ["dashboard"] });
  };
  const prefs: Preferences = {
    theme: "system",
    collapsed: false,
    saved_views: [],
    ...user?.preferences,
  };
  if (loading)
    return (
      <div className="app-loading">
        <img src="/brand/symbol.svg" alt="" />
        Cargando Delivery Intelligence…
      </div>
    );
  if (!user)
    return (
      <Login
        onLogin={(u) => {
          client.clear();
          setUser(u);
        }}
      />
    );
  const flat = groups.flatMap((g) => g.items);
  const title =
    flat.find(([path]) => path === location.pathname)?.[1] ||
    (location.pathname.startsWith("/proyectos/")
      ? "Ficha de proyecto"
      : location.pathname === "/perfil"
        ? "Mi perfil"
        : location.pathname === "/alertas"
          ? "Alertas y eventos"
          : "Página no encontrada");
  const data = dashboard.data;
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
    ].includes(location.pathname) ||
    location.pathname.startsWith("/proyectos/");
  const activeCount = Object.entries(filters).filter(
    ([k, v]) => v !== defaultFilters[k as keyof Filters],
  ).length;
  const can = (permission: string) => user.permissions.includes(permission);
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
          <img src="/brand/symbol.svg" alt="" />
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
              onPreferences({ ...prefs, collapsed: !prefs.collapsed })
            }
          >
            {prefs.collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
          </button>
        </div>
        <nav aria-label="Navegación principal">
          {groups.map((g) => (
            <div className="nav-group" key={g.name}>
              <p>{g.name}</p>
              {g.items
                .filter(([path]) => path !== "/importaciones" || can("import"))
                .filter(([path]) => path !== "/informes" || can("export"))
                .map(([path, label, Icon]) => (
                  <NavLink
                    key={path}
                    to={path}
                    end={path === "/"}
                    title={prefs.collapsed ? label : undefined}
                  >
                    <Icon size={19} strokeWidth={1.6} />
                    <span>{label}</span>
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="environment-dot" />
          <span>Entorno de demostración</span>
          <small>v0.1</small>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-button mobile-toggle"
            aria-label="Abrir navegación"
            onClick={() => setMobile(!mobile)}
          >
            <Menu size={21} />
          </button>
          <button className="global-search" onClick={() => setSearchOpen(true)}>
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
              <Bell size={20} />
              {data?.alerts.some((a) => !a.acknowledged) && <i />}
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
                        await api("/auth/logout", { method: "POST" });
                        setUser(null);
                        client.clear();
                        navigate("/");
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
              <div className="eyebrow page-eyebrow">
                ESPACIO DE TRABAJO /{" "}
                {location.pathname === "/configuracion"
                  ? "PREFERENCIAS"
                  : "ANALÍTICA DE PROYECTOS"}
              </div>
              <h1>{title}</h1>
              <p>
                {descriptions[location.pathname] ||
                  "Análisis detallado del rendimiento y sus datos de origen."}
              </p>
            </div>
            <div className="reference">
              <span className="live-dot" />
              Corte: {dateLabel(data?.reference)}
            </div>
          </div>
          {analytical && (
            <>
              <div className="filter-bar">
                <div className="filter-main">
                  <label className="period-filter">
                    <span className="sr-only">Desde</span>
                    <input
                      aria-label="Fecha inicial"
                      type="date"
                      value={filters.start}
                      onChange={(e) =>
                        setFilters({ ...filters, start: e.target.value })
                      }
                    />
                    <span>–</span>
                    <input
                      aria-label="Fecha final"
                      type="date"
                      value={filters.end}
                      onChange={(e) =>
                        setFilters({ ...filters, end: e.target.value })
                      }
                    />
                  </label>
                  <select
                    aria-label="Filtrar por departamento"
                    value={filters.department}
                    onChange={(e) =>
                      setFilters({ ...filters, department: e.target.value })
                    }
                  >
                    <option value="">Todos los departamentos</option>
                    {catalog.data?.departments.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Filtrar por proyecto"
                    value={filters.project}
                    onChange={(e) =>
                      setFilters({ ...filters, project: e.target.value })
                    }
                  >
                    <option value="">Todos los proyectos</option>
                    {catalog.data?.projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <button
                    className={"button " + (advanced ? "selected" : "")}
                    onClick={() => setAdvanced(!advanced)}
                    aria-expanded={advanced}
                  >
                    <SlidersHorizontal size={17} />
                    <span>Filtros{activeCount ? " · " + activeCount : ""}</span>
                  </button>
                </div>
                <div className="view-actions">
                  <button
                    className="icon-button"
                    aria-label="Guardar vista"
                    onClick={() => setSaveView(true)}
                  >
                    <Bookmark size={18} />
                  </button>
                  {activeCount > 0 && (
                    <button
                      className="text-link"
                      onClick={() => setFilters(defaultFilters)}
                    >
                      Restablecer
                    </button>
                  )}
                </div>
              </div>
              {advanced && (
                <div className="advanced-filters panel">
                  <label>
                    Programa
                    <select
                      multiple
                      value={filters.program ? filters.program.split(",") : []}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          program: Array.from(e.target.selectedOptions)
                            .map((o) => o.value)
                            .filter(Boolean)
                            .join(","),
                        })
                      }
                    >
                      <option value="">Todos los programas</option>
                      {catalog.data?.programs.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Estado
                    <select
                      multiple
                      value={filters.status ? filters.status.split(",") : []}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          status: Array.from(e.target.selectedOptions)
                            .map((o) => o.value)
                            .filter(Boolean)
                            .join(","),
                        })
                      }
                    >
                      <option value="">Todos los estados</option>
                      {catalog.data?.statuses.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Moneda
                    <select
                      value={filters.currency}
                      onChange={(e) =>
                        setFilters({ ...filters, currency: e.target.value })
                      }
                    >
                      {catalog.data?.currencies.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Vistas guardadas
                    <select
                      aria-label="Vistas guardadas"
                      value=""
                      onChange={(e) => {
                        const view = prefs.saved_views[Number(e.target.value)];
                        if (view) setFilters(view.filters);
                      }}
                    >
                      <option value="">Seleccionar vista</option>
                      {prefs.saved_views.map((v, i) => (
                        <option key={i} value={i}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              {activeCount > 0 && (
                <div className="filter-chips">
                  {Object.entries(filters)
                    .filter(
                      ([k, v]) => v !== defaultFilters[k as keyof Filters],
                    )
                    .map(([key, value]) => (
                      <button
                        key={key}
                        onClick={() =>
                          setFilters({
                            ...filters,
                            [key]: defaultFilters[key as keyof Filters],
                          })
                        }
                      >
                        {
                          (
                            {
                              start: "Desde",
                              end: "Hasta",
                              department: "Departamento",
                              project: "Proyecto",
                              status: "Estado",
                              program: "Programa",
                              currency: "Moneda",
                            } as Record<string, string>
                          )[key]
                        }
                        : {value}
                        <X size={12} />
                      </button>
                    ))}
                </div>
              )}
            </>
          )}
          {dashboard.isLoading && (
            <div
              className="skeleton-grid"
              role="status"
              aria-label="Cargando datos"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div className="skeleton" key={n} />
              ))}
            </div>
          )}
          {dashboard.error && (
            <div className="error" role="alert">
              {dashboard.error.message}
              <button className="button" onClick={() => dashboard.refetch()}>
                Reintentar
              </button>
            </div>
          )}
          {data && (
            <Routes>
              <Route
                path="/"
                element={<Executive data={data} setFilters={setFilters} />}
              />
              <Route
                path="/portafolio"
                element={
                  <Panel title="Portafolio de proyectos">
                    <ProjectTable projects={data.projects} />
                  </Panel>
                }
              />
              <Route
                path="/proyectos"
                element={
                  <Panel title="Proyectos tecnológicos">
                    <ProjectTable projects={data.projects} />
                  </Panel>
                }
              />
              <Route
                path="/proyectos/:id"
                element={<ProjectDetail filters={filters} />}
              />
              <Route path="/indicadores" element={<Indicators data={data} />} />
              <Route
                path="/analisis-financiero"
                element={<Financial data={data} />}
              />
              <Route
                path="/analisis-operativo"
                element={<Operational data={data} />}
              />
              <Route
                path="/tendencias"
                element={
                  <>
                    <EVMChart history={data.history} currency={data.currency} />
                    <Panel title="Procedencia de los históricos">
                      <p>
                        Snapshots persistentes por proyecto y fecha. Los datos
                        iniciales son sintéticos y reproducibles; los importados
                        conservan su lote de origen.
                      </p>
                      <p className="small muted">
                        Los valores son acumulados a cada corte. La vista
                        mensual muestra diferencias entre snapshots, no costes
                        transaccionales. El primer punto usa el acumulado
                        disponible.
                      </p>
                    </Panel>
                  </>
                }
              />
              <Route path="/fuentes" element={<Sources data={data} />} />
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
              <Route path="/calidad" element={<Quality data={data} />} />
              <Route
                path="/integraciones"
                element={
                  <Integrations notify={notify} isAdmin={can("admin")} />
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
              <Route path="/alertas" element={<Alerts data={data} full />} />
              <Route
                path="*"
                element={
                  <Empty>
                    Página no encontrada.{" "}
                    <Link to="/">Volver a la vista ejecutiva</Link>
                  </Empty>
                }
              />
            </Routes>
          )}
          <footer className="workspace-footer">
            <span>
              Delivery Intelligence <span className="footer-separator">/</span>{" "}
              PMO Analytics
            </span>
            <span>Datos sintéticos reproducibles · EUR · 2026</span>
          </footer>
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
            <X size={16} />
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
              .filter((item) =>
                item.label
                  .toLocaleLowerCase()
                  .includes(search.toLocaleLowerCase()),
              )
              .slice(0, 12)
              .map((item, i) => (
                <button
                  key={i}
                  onClick={() => {
                    navigate(item.path);
                    setSearchOpen(false);
                    setSearch("");
                  }}
                >
                  <span>{item.label}</span>
                  <small>{item.kind}</small>
                </button>
              ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
