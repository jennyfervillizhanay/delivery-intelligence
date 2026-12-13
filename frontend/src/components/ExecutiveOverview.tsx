import {
  CalendarDays,
  Coins,
  Database,
  Flag,
  Layers,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import { money, number } from "../api";
import type { Dashboard, Filters } from "../types";
import { Alerts } from "./analytics";
import { EVMChart, PerformanceChart, PortfolioChart } from "./charts";

import { Empty, InfoTip, Panel, Status } from "./ui";

export function ExecutiveOverview({
  data,
  setFilters,
}: {
  data: Dashboard;
  setFilters: (fn: (old: Filters) => Filters) => void;
}) {
  const s = data.summary;
  const q = data.quality;
  const amount = (v: number) =>
    money(v, data.currency).replace(/,00(?=\s)/, "");
  const kpiAmount = (value: number) =>
    new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: data.currency,
      maximumFractionDigits: 0,
      useGrouping: "always",
    }).format(value);
  const cards = [
    {
      label: "Proyectos",
      value: number(data.projects.length, 0),
      icon: Layers,
      note: "En el portafolio",
      className: "",
    },
    {
      label: "Valor planificado (PV)",
      value: kpiAmount(s.pv),
      icon: Database,
      note: "Línea base al corte",
      className: "kpi-light",
    },
    {
      label: "Coste real (AC)",
      value: kpiAmount(s.ac),
      icon: Coins,
      note: "Coste acumulado",
      className: "kpi-light",
    },
    {
      label: "Valor ganado (EV)",
      value: kpiAmount(s.ev),
      icon: Layers,
      note: "EV acumulado",
      className: "",
    },
    {
      label: "CPI",
      value: number(s.cpi),
      icon: TrendingUp,
      note: "Eficiencia de costes",
      className: "",
    },
    {
      label: "SPI",
      value: number(s.spi),
      icon: CalendarDays,
      note: "Eficiencia del cronograma",
      className: "",
    },
    {
      label: "Entregas a tiempo",
      value: s.otd == null ? "No disponible" : number(s.otd, 1) + " %",
      icon: Flag,
      note: `${s.ontime} de ${s.completed} completadas`,
      className: "kpi-dark",
    },
  ];
  const indicators = [
    {
      label: "CPI",
      detail: "Eficiencia de costes",
      value: s.cpi,
      target: "≥ 1,00",
      good: s.cpi == null ? null : s.cpi >= 1,
      display: number(s.cpi),
    },
    {
      label: "SPI",
      detail: "Eficiencia del cronograma",
      value: s.spi,
      target: "≥ 1,00",
      good: s.spi == null ? null : s.spi >= 1,
      display: number(s.spi),
    },
    {
      label: "Entregas a tiempo",
      detail: "Completadas en plazo",
      value: s.otd,
      target: "≥ 80,0 %",
      good: s.otd == null ? null : s.otd >= 80,
      display: s.otd == null ? "No disponible" : number(s.otd, 1) + " %",
    },
    {
      label: "Eficiencia de costes",
      detail: "CV / EV",
      value: s.cost_variance_pct,
      target: "≥ 0,0 %",
      good: s.cost_variance_pct == null ? null : s.cost_variance_pct >= 0,
      display:
        s.cost_variance_pct == null
          ? "No disponible"
          : number(s.cost_variance_pct * 100, 1) + " %",
    },
  ];
  if (!data.projects.length)
    return (
      <Empty>
        Sin datos para esta selección y fecha de corte. Revisa los filtros.
      </Empty>
    );
  return (
    <div className="overview">
      <div className="overview-kpis">
        {cards.map(({ label, value, icon: Icon, note, className }) => (
          <article className={"overview-kpi " + className} key={label}>
            <div className="overview-kpi-label">
              <Icon size={20} strokeWidth={1.6} />
              <span>{label}</span>
            </div>
            <strong>{value}</strong>
            <p>{note}</p>
          </article>
        ))}
      </div>
      <div className="overview-grid">
        <div className="overview-portfolio">
          <PortfolioChart
            statuses={data.statuses}
            onSelect={(status) => setFilters((f) => ({ ...f, status }))}
          />
        </div>
        <Panel
          title="Resumen EVM"
          className="overview-evm"
          action={
            <InfoTip text="Valores acumulados al corte: PV planificado, EV ganado y AC real. CV = EV − AC; SV = EV − PV." />
          }
        >
          <dl className="evm-summary">
            {[
              ["PV · Planificado", s.pv],
              ["EV · Ganado", s.ev],
              ["AC · Real", s.ac],
              ["CV (EV − AC)", s.cv],
              ["SV (EV − PV)", s.sv],
            ].map(([label, value], i) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd
                  className={
                    i > 2
                      ? Number(value) >= 0
                        ? "value-positive"
                        : "value-negative"
                      : ""
                  }
                >
                  {i > 2 && Number(value) > 0 ? "+" : ""}
                  {amount(Number(value))}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel
          title="Rendimiento financiero"
          className="overview-financial"
          action={
            <InfoTip text="PV y AC acumulados al corte. Comparar ambos valores no sustituye al CPI, que relaciona EV con AC." />
          }
        >
          <p className="small muted">Valor planificado y coste real</p>
          <div className="financial-comparison">
            {[
              { label: "Planificado (PV)", value: s.pv },
              { label: "Coste real (AC)", value: s.ac },
            ].map((item) => (
              <div key={item.label}>
                <span>{item.label}</span>
                <div className="performance-track">
                  <i
                    style={{
                      width:
                        Math.max(
                          0,
                          Math.min(
                            100,
                            (item.value / Math.max(s.pv, s.ac, 1)) * 100,
                          ),
                        ) + "%",
                    }}
                  />
                </div>
                <b>{amount(item.value)}</b>
              </div>
            ))}
          </div>
        </Panel>
        <Panel
          title="Rendimiento del portafolio"
          className="overview-performance"
        >
          {[
            { label: "Presupuesto (CPI)", value: s.cpi },
            { label: "Cronograma (SPI)", value: s.spi },
          ].map((item) => (
            <div className="performance-item" key={item.label}>
              <div>
                <span>{item.label}</span>
                <b>{number(item.value)}</b>
              </div>
              <div
                className="performance-track"
                role="img"
                aria-label={`${item.label}: ${number(item.value)}; objetivo 1,00`}
              >
                <i
                  style={{
                    width:
                      Math.min(
                        100,
                        Math.max(0, ((item.value ?? 0) / 1.5) * 100),
                      ) + "%",
                  }}
                />
                <span />
              </div>
            </div>
          ))}
          <p className="small muted">Objetivo 1,00 · escala hasta 1,50</p>
        </Panel>
        <div className="overview-chart">
          <div className="overview-earned-chart">
            <EVMChart history={data.history} currency={data.currency} />
          </div>
          <div className="overview-performance-chart">
            <PerformanceChart history={data.history} />
          </div>
        </div>
        <Panel
          title="Indicadores clave"
          className="overview-indicators"
          action={
            <Link className="text-link" to="/indicadores">
              Ver indicadores
            </Link>
          }
        >
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Indicadores clave"
          >
            <table className="indicator-summary">
              <thead>
                <tr>
                  <th>Indicador</th>
                  <th>Valor</th>
                  <th>Objetivo</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {indicators.map((i) => (
                  <tr key={i.label}>
                    <td>
                      <b>{i.label}</b>
                      <small>{i.detail}</small>
                    </td>
                    <td>
                      <b>{i.display}</b>
                    </td>
                    <td>{i.target}</td>
                    <td>
                      <span
                        className={
                          "status " +
                          (i.good == null ? "" : i.good ? "good" : "risk")
                        }
                      >
                        {i.good == null
                          ? "Sin datos"
                          : i.good
                            ? "En objetivo"
                            : "Bajo objetivo"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel
          title="Entregas y operación"
          className="overview-operation"
          action={
            <InfoTip text="Entregas a tiempo sobre entregas completadas; hitos en plazo sobre hitos con vencimiento en el periodo." />
          }
        >
          <div className="operation-summary">
            <div>
              <CalendarDays size={23} strokeWidth={1.5} />
              <strong>{s.otd == null ? "N/D" : number(s.otd, 1) + " %"}</strong>
              <span>Entregas a tiempo</span>
              <small>
                {s.ontime} de {s.completed} completadas
              </small>
            </div>
            <div>
              <Flag size={23} strokeWidth={1.5} />
              <strong>
                {s.milestone_rate == null
                  ? "N/D"
                  : number(s.milestone_rate, 1) + " %"}
              </strong>
              <span>Hitos en plazo</span>
              <small>
                {s.milestones_ontime} de {s.milestones} evaluados
              </small>
            </div>
            <div>
              <Layers size={23} strokeWidth={1.5} />
              <strong>{s.overdue}</strong>
              <span>Actividades vencidas</span>
              <small>Pendientes al corte</small>
            </div>
          </div>
        </Panel>
        <Panel
          title="Calidad de datos"
          className="overview-quality"
          action={
            <Link className="text-link" to="/calidad">
              Revisar
            </Link>
          }
        >
          <div className="overview-quality-body">
            <div>
              <strong>
                {q.available.rate == null
                  ? "N/D"
                  : number(q.available.rate, 1) + " %"}
              </strong>
              <span>Registros válidos</span>
              <small>
                {q.available.valid} de {q.available.total} evaluados
              </small>
            </div>
            <div>
              <p>
                <i className="quality-dot error-dot" />
                <b>{q.available.rejected}</b> incidencias analíticas
              </p>
              <p>
                <i className="quality-dot warning-dot" />
                <b>{q.warnings}</b> advertencias de importación
              </p>
              <p>
                <i className="quality-dot neutral-dot" />
                <b>{q.duplicates}</b> duplicados rechazados
              </p>
            </div>
          </div>
        </Panel>
        <div className="overview-alerts">
          <Alerts data={data} />
        </div>
        <Panel
          title="Rendimiento por proyecto"
          className="overview-projects"
          action={
            <Link to="/portafolio" className="text-link">
              Ver portafolio
            </Link>
          }
        >
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Rendimiento de proyectos"
          >
            <table className="overview-project-table">
              <thead>
                <tr>
                  <th>Proyecto</th>
                  <th>Estado</th>
                  <th>Avance</th>
                  <th>CPI</th>
                  <th>SPI</th>
                  <th>Desviación</th>
                </tr>
              </thead>
              <tbody>
                {data.projects.slice(0, 5).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={"/proyectos/" + p.id}>{p.name}</Link>
                    </td>
                    <td>
                      <Status value={p.status} />
                    </td>
                    <td>
                      <div className="overview-progress">
                        <span>
                          {p.actual_pct == null
                            ? "N/D"
                            : number(p.actual_pct, 0) + " %"}
                        </span>
                        <div className="track">
                          <i
                            style={{
                              width:
                                Math.max(0, Math.min(100, p.actual_pct ?? 0)) +
                                "%",
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>{number(p.cpi)}</td>
                    <td>{number(p.spi)}</td>
                    <td
                      className={
                        p.cv >= 0 ? "value-positive" : "value-negative"
                      }
                    >
                      {p.cv > 0 ? "+" : ""}
                      {amount(p.cv)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}
