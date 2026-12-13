import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Coins,
  Layers,
  Target,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, money, number } from "../api";
import type { Dashboard, Filters, Metrics } from "../types";
import {
  DeviationChart,
  EVMChart,
  OperationalChart,
  PortfolioChart,
} from "./charts";
import ProjectTable from "./ProjectTable";
import { Empty, InfoTip, Panel } from "./ui";
export function Kpis({ data }: { data: Dashboard }) {
  const s = data.summary;
  return (
    <div className="kpi-grid">
      {[
        {
          label: "CPI",
          value: number(s.cpi),
          note: "Eficiencia de costes",
          formula:
            "EV / AC. Se calcula como cociente de sumas, no como promedio de índices.",
          icon: Layers,
          tone: "green",
        },
        {
          label: "SPI",
          value: number(s.spi),
          note: "Eficiencia del cronograma",
          formula:
            "EV / PV. Un resultado inferior a 1 indica menos valor ganado que el planificado.",
          icon: CalendarDays,
          tone: "copper",
        },
        {
          label: "Entregas a tiempo",
          value: s.otd == null ? "No disponible" : number(s.otd, 1) + " %",
          note: `${s.ontime} de ${s.completed} completadas`,
          formula:
            "Entregas completadas dentro de plazo / entregas completadas en el periodo. Excluye actividades pendientes.",
          icon: Target,
          tone: "green",
        },
        {
          label: "Eficiencia de costes",
          value:
            s.cost_variance_pct == null
              ? "No disponible"
              : number(s.cost_variance_pct * 100, 1) + " %",
          note: money(s.cv, data.currency) + " · CV / EV",
          formula:
            "(EV − AC) / EV. Un valor positivo representa eficiencia favorable respecto al valor ganado.",
          icon: Coins,
          tone: "champagne",
        },
      ].map((k) => (
        <div className={"kpi " + k.tone} key={k.label}>
          <div className="kpi-icon">
            <k.icon size={29} strokeWidth={1.5} />
          </div>
          <div>
            <div className="kpi-label">
              {k.label}
              <InfoTip text={k.formula} />
            </div>
            <strong
              className={k.value === "No disponible" ? "unavailable" : ""}
            >
              {k.value}
            </strong>
            <p>{k.note}</p>
            <Sparkline
              values={data.history.map((h) =>
                k.label === "CPI"
                  ? h.cpi
                  : k.label === "SPI"
                    ? h.spi
                    : k.label === "Entregas a tiempo"
                      ? h.otd
                      : h.cost_variance_pct,
              )}
              label={k.label}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
export function Budget({
  summary: s,
  currency,
}: {
  summary: Metrics;
  currency: string;
}) {
  const pct = s.bac ? (s.ac / s.bac) * 100 : 0;
  return (
    <Panel
      title="Presupuesto del portafolio"
      action={
        <Link className="text-link" to="/analisis-financiero">
          Ver detalle <ArrowUpRight size={15} />
        </Link>
      }
    >
      <div className="budget-track">
        <i style={{ width: Math.max(0, Math.min(pct, 100)) + "%" }} />
      </div>
      <div className="budget-stats">
        <div>
          <i className="legend-dot" />
          <strong>{money(s.ac, currency)}</strong>
          <span>Ejecutado ({number(pct, 1)} %)</span>
        </div>
        <div>
          <i className="legend-dot neutral" />
          <strong>{money(s.remaining, currency)}</strong>
          <span>Presupuesto restante</span>
        </div>
        <div>
          <strong>{money(s.bac, currency)}</strong>
          <span>Presupuesto aprobado</span>
        </div>
      </div>
    </Panel>
  );
}
export function Alerts({
  data,
  full = false,
}: {
  data: Dashboard;
  full?: boolean;
}) {
  const client = useQueryClient();
  const [error, setError] = useState("");
  const rows = full
    ? data.alerts
    : data.alerts.filter((a) => !a.acknowledged).slice(0, 2);
  return (
    <Panel
      title="Alertas y eventos"
      action={
        !full && (
          <Link className="text-link" to="/alertas">
            Ver todas <ArrowUpRight size={15} />
          </Link>
        )
      }
    >
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!rows.length ? (
        <Empty>
          <Check size={20} /> No hay alertas pendientes en esta selección.
        </Empty>
      ) : (
        <div className="alert-list">
          {rows.map((a) => (
            <div className="alert-row" key={a.key}>
              <TriangleAlert size={18} />
              <Link to={"/proyectos/" + a.project}>{a.name}</Link>
              <span className="status risk">
                {a.metric} {number(a.value)}
              </span>
              {full && (
                <span className="small muted">
                  Umbral {number(a.threshold)} · {a.date} · {a.severity}
                </span>
              )}
              <button
                className="icon-button"
                aria-label={"Reconocer alerta de " + a.name}
                title="Reconocer alerta"
                disabled={a.acknowledged}
                onClick={async () => {
                  try {
                    await api("/alerts/acknowledge", {
                      method: "POST",
                      body: JSON.stringify({ key: a.key }),
                    });
                    client.invalidateQueries({ queryKey: ["dashboard"] });
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                <Check size={17} />
              </button>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
export function QualitySummary({ data }: { data: Dashboard }) {
  const q = data.quality,
    a = q.available;
  return (
    <Panel
      title="Calidad de datos"
      action={
        <Link to="/calidad" className="text-link">
          Revisar calidad
        </Link>
      }
    >
      <div className="quality-head">
        <strong>
          {a.rate == null ? "Sin datos" : number(a.rate, 1) + " %"}
        </strong>
        <span>Registros analíticos evaluados</span>
      </div>
      <div className="quality-track">
        <i style={{ width: (a.rate ?? 0) + "%" }} />
      </div>
      <div className="quality-row">
        <span>Válidos / evaluados</span>
        <b>
          {a.valid} / {a.total}
        </b>
      </div>
      <div className="quality-row">
        <span>Incidencias analíticas</span>
        <b>{a.rejected}</b>
      </div>
      <div className="import-quality-note">
        <strong>Importaciones</strong>
        <span>
          {q.rate == null ? "Sin datos" : number(q.rate, 1) + " % válidas"} ·{" "}
          {q.total} filas evaluadas
        </span>
        <span>
          {q.rejected} rechazadas, incluidas {q.duplicates} duplicadas
        </span>
      </div>
      <p className="small muted">
        Ámbitos independientes. Una importación rechazada no reduce por sí sola
        la calidad del conjunto disponible.
      </p>
    </Panel>
  );
}
function Sparkline({
  values,
  label,
}: {
  values: (number | null)[];
  label: string;
}) {
  const known = values
    .map((v, i) => ({ v, i }))
    .filter((p): p is { v: number; i: number } => p.v !== null);
  if (known.length < 2) return null;
  const top = Math.max(1, ...known.map((p) => p.v));
  const bottom = Math.min(0, ...known.map((p) => p.v));
  const points = known
    .map(
      (p) =>
        `${(p.i * 90) / Math.max(1, values.length - 1)},${26 - ((p.v - bottom) / (top - bottom || 1)) * 23}`,
    )
    .join(" ");
  return (
    <svg
      className="sparkline"
      viewBox="0 0 94 30"
      role="img"
      aria-label={
        "Serie histórica de " +
        label +
        "; escala desde " +
        number(bottom) +
        " hasta " +
        number(top)
      }
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}
export function Executive({
  data,
  setFilters,
}: {
  data: Dashboard;
  setFilters: (fn: (old: Filters) => Filters) => void;
}) {
  if (!data.projects.length)
    return (
      <Empty>
        Sin datos para esta selección y fecha de corte. Revisa los filtros.
      </Empty>
    );
  return (
    <>
      <Kpis data={data} />
      <div className="dashboard-primary">
        <EVMChart history={data.history} currency={data.currency} />
        <PortfolioChart
          statuses={data.statuses}
          onSelect={(status) => setFilters((f) => ({ ...f, status }))}
        />
      </div>
      <div className="dashboard-secondary">
        <Panel
          title="Rendimiento por proyecto"
          action={
            <Link to="/portafolio" className="text-link">
              Ver portafolio <ArrowUpRight size={15} />
            </Link>
          }
        >
          <ProjectTable projects={data.projects} compact />
        </Panel>
        <QualitySummary data={data} />
      </div>
      <div className="two-columns">
        <Budget summary={data.summary} currency={data.currency} />
        <Alerts data={data} />
      </div>
      <DeviationChart projects={data.projects} currency={data.currency} />
    </>
  );
}
export function Financial({ data }: { data: Dashboard }) {
  if (!data.projects.length)
    return (
      <Empty>
        Sin datos para esta selección y fecha de corte. Revisa los filtros.
      </Empty>
    );
  return (
    <>
      <Kpis data={data} />
      <div className="two-columns">
        <EVMChart history={data.history} currency={data.currency} />
        <DeviationChart projects={data.projects} currency={data.currency} />
      </div>
      <div className="estimates">
        {[
          ["eac", "Estimación al finalizar"],
          ["etc", "Estimación del coste pendiente"],
          ["vac", "Variación estimada al finalizar"],
          ["tcpi", "Eficiencia necesaria"],
        ].map(([key, label]) => (
          <Panel key={key} title={label}>
            <strong className="metric-value">
              {key === "tcpi"
                ? number(data.summary.tcpi)
                : money(data.summary[key as "eac"], data.currency)}
            </strong>
            <p className="small muted">
              {key === "tcpi"
                ? "(BAC − EV) / (BAC − AC)"
                : "Método CPI constante: EAC = BAC / CPI"}
            </p>
          </Panel>
        ))}
      </div>
      <Budget summary={data.summary} currency={data.currency} />
      <Panel title="Detalle financiero">
        <ProjectTable projects={data.projects} />
      </Panel>
      <p className="small muted">
        Las estimaciones suponen eficiencia de costes constante. Son escenarios
        analíticos. SV se expresa en dinero. Presupuesto restante y ETC
        representan conceptos distintos.
      </p>
    </>
  );
}
export function Operational({ data }: { data: Dashboard }) {
  if (!data.projects.length)
    return (
      <Empty>
        Sin datos para esta selección y fecha de corte. Revisa los filtros.
      </Empty>
    );
  return (
    <>
      <div className="estimates">
        {[
          ["otd", "Entregas a tiempo", "%"],
          ["throughput", "Entregas completadas", "entregas"],
          ["lead_time", "Tiempo total mediano", "días"],
          ["cycle_time", "Tiempo de ciclo mediano", "días"],
        ].map(([k, label, unit]) => (
          <Panel key={k} title={label}>
            <strong className="metric-value">
              {number(data.summary[k as "otd"], 1)} <small>{unit}</small>
            </strong>
          </Panel>
        ))}
      </div>
      <OperationalChart projects={data.projects} />
      <div className="two-columns">
        <Panel title="Cumplimiento de hitos">
          <strong className="metric-value">
            {number(data.summary.milestone_rate, 1)} %
          </strong>
          <p>
            {data.summary.milestones_ontime} de {data.summary.milestones} hitos
            con vencimiento en el periodo se completaron a tiempo.
          </p>
        </Panel>
        <Panel title="Actividades vencidas">
          <strong className="metric-value">{data.summary.overdue}</strong>
          <p>
            Actividades pendientes a la fecha de corte y con fecha de
            vencimiento anterior o igual.
          </p>
        </Panel>
      </div>
      <Panel title="Distribuciones de tiempos">
        <div className="two-columns">
          <div>
            <h3>Tiempo total · días por entrega</h3>
            <p className="small muted">
              Desde creación hasta finalización. Mediana sobre{" "}
              {data.summary.lead_distribution.length} entregas.
            </p>
            <div className="distribution">
              {Object.entries(
                data.summary.lead_distribution.reduce<Record<number, number>>(
                  (a, n) => ((a[n] = (a[n] || 0) + 1), a),
                  {},
                ),
              ).map(([days, count]) => (
                <div key={days}>
                  <span>{days} días</span>
                  <div className="track">
                    <i
                      style={{
                        width:
                          (count / Math.max(1, data.summary.completed)) * 100 +
                          "%",
                      }}
                    />
                  </div>
                  <b>{count}</b>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3>Tiempo de ciclo · días por entrega</h3>
            <p className="small muted">
              Desde inicio hasta finalización. Se excluyen fechas de inicio
              ausentes.
            </p>
            <div className="distribution">
              {Object.entries(
                data.summary.cycle_distribution.reduce<Record<number, number>>(
                  (a, n) => ((a[n] = (a[n] || 0) + 1), a),
                  {},
                ),
              ).map(([days, count]) => (
                <div key={days}>
                  <span>{days} días</span>
                  <div className="track">
                    <i
                      style={{
                        width:
                          (count / Math.max(1, data.summary.completed)) * 100 +
                          "%",
                      }}
                    />
                  </div>
                  <b>{count}</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Panel>
    </>
  );
}
