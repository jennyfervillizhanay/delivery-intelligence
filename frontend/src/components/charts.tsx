import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { dateLabel, money, number } from "../api";
import type { History, Project } from "../types";
import { Empty, Panel } from "./ui";
const chartColors = [
  "var(--mineral)",
  "var(--champagne)",
  "var(--copper)",
  "var(--mineral)",
  "#b9b8b2",
];
export function EVMChart({
  history,
  currency = "EUR",
}: {
  history: History[];
  currency?: string;
}) {
  const [mode, setMode] = useState("Acumulado");
  const [visible, setVisible] = useState(["pv", "ev", "ac"]);
  const points =
    mode === "Acumulado"
      ? history
      : history.map((p) => ({
          ...p,
          pv: p.period_pv,
          ev: p.period_ev,
          ac: p.period_ac,
        }));
  return (
    <Panel
      title="Valor ganado (EVM)"
      className="evm-panel"
      action={
        <div className="segmented">
          {["Acumulado", "Mensual"].map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {m}
            </button>
          ))}
        </div>
      }
    >
      {!history.length ? (
        <Empty>No hay snapshots en el periodo seleccionado.</Empty>
      ) : (
        <>
          <p className="chart-unit">
            Importes en {currency} ·{" "}
            {mode === "Mensual"
              ? "Diferencias entre cortes"
              : "Valores acumulados"}
          </p>
          {mode === "Mensual" && history.some((p) => !p.period_complete) && (
            <p className="small muted">
              Sin comparación anterior en algunos cortes: los valores
              desconocidos no se sustituyen por cero.
            </p>
          )}
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={points}
                margin={{ top: 15, right: 12, left: 5, bottom: 0 }}
              >
                <defs>
                  {["pv", "ev", "ac"].map((k, i) => (
                    <linearGradient
                      key={k}
                      id={"area-" + k}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={
                          [chartColors[0], chartColors[2], "var(--series-ac)"][
                            i
                          ]
                        }
                        stopOpacity={0.2}
                      />
                      <stop
                        offset="100%"
                        stopColor={
                          [chartColors[0], chartColors[2], "var(--series-ac)"][
                            i
                          ]
                        }
                        stopOpacity={0}
                      />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) =>
                    new Date(v + "T12:00:00").toLocaleDateString("es-ES", {
                      month: "short",
                    })
                  }
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 13 }}
                  minTickGap={20}
                />
                <YAxis
                  tickFormatter={(v) =>
                    v >= 1e6
                      ? number(v / 1e6, 1) + " M"
                      : number(v / 1000, 0) + " k"
                  }
                  width={58}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 13 }}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    color: "var(--text)",
                  }}
                  labelFormatter={(v) => dateLabel(String(v))}
                  formatter={(v) => money(Number(v), currency)}
                />
                {[
                  ["pv", "PV · Planificado"],
                  ["ev", "EV · Ganado"],
                  ["ac", "AC · Real"],
                ].map(
                  ([key, name], i) =>
                    visible.includes(key) && (
                      <Area
                        key={key}
                        type="monotone"
                        dataKey={key}
                        name={name}
                        stroke={
                          [chartColors[0], chartColors[2], "var(--series-ac)"][
                            i
                          ]
                        }
                        fill={"url(#area-" + key + ")"}
                        strokeWidth={2.2}
                        dot={{ r: 3, strokeWidth: 1.5 }}
                        isAnimationActive={false}
                      />
                    ),
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend">
            {[
              ["pv", "PV · Planificado"],
              ["ev", "EV · Ganado"],
              ["ac", "AC · Real"],
            ].map(([key, label], i) => (
              <button
                key={key}
                aria-pressed={visible.includes(key)}
                style={{ opacity: visible.includes(key) ? 1 : 0.45 }}
                onClick={() =>
                  setVisible((v) =>
                    v.includes(key) ? v.filter((x) => x !== key) : [...v, key],
                  )
                }
              >
                <i
                  style={{
                    background: [
                      chartColors[0],
                      chartColors[2],
                      "var(--series-ac)",
                    ][i],
                  }}
                />
                {label}
              </button>
            ))}
          </div>
          <details className="data-alternative">
            <summary>Consultar datos y valores exactos</summary>
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Tabla de datos desplazable"
            >
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>PV</th>
                    <th>EV</th>
                    <th>AC</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((p) => (
                    <tr key={p.date}>
                      <td>{dateLabel(p.date)}</td>
                      <td>{money(p.pv, currency)}</td>
                      <td>{money(p.ev, currency)}</td>
                      <td>{money(p.ac, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </Panel>
  );
}
export function PortfolioChart({
  statuses,
  onSelect,
}: {
  statuses: Record<string, number>;
  onSelect: (status: string) => void;
}) {
  const data = Object.entries(statuses).map(([name, value]) => ({
    name,
    value,
  }));
  const total = data.reduce((a, b) => a + b.value, 0);
  return (
    <Panel title="Estado del portafolio">
      <div className="portfolio-chart">
        <div className="donut">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                innerRadius="72%"
                outerRadius="95%"
                stroke="none"
                isAnimationActive={false}
              >
                {data.map((d, i) => (
                  <Cell key={d.name} fill={chartColors[i]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-label">
            <strong>{total}</strong>
            <span>Proyectos</span>
          </div>
        </div>
        <div className="donut-legend">
          {data.map((d, i) => (
            <button key={d.name} onClick={() => onSelect(d.name)}>
              <i style={{ background: chartColors[i] }} />
              <span>{d.name}</span>
              <b>{d.value}</b>
              <small>
                {total ? number((d.value / total) * 100, 1) : "0"} %
              </small>
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
}
export function DeviationChart({
  projects,
  currency,
}: {
  projects: Project[];
  currency: string;
}) {
  return (
    <Panel
      title="Desviaciones de costes"
      action={<span className="muted small">CV = EV − AC</span>}
    >
      <div style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={projects
              .filter((p) => p.cv !== 0)
              .slice(0, 8)
              .map((p) => ({ ...p, label: p.name.split(" · ")[0] }))}
            layout="vertical"
            margin={{ left: 0, right: 24, top: 8, bottom: 8 }}
          >
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis
              type="number"
              tickFormatter={(v) => number(v / 1000, 0) + " k"}
              tick={{ fill: "var(--muted)", fontSize: 13 }}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={64}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--text)", fontSize: 13 }}
            />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                color: "var(--text)",
              }}
              formatter={(v) => money(Number(v), currency)}
            />
            <Bar
              dataKey="cv"
              name="CV"
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            >
              {projects
                .filter((p) => p.cv !== 0)
                .slice(0, 8)
                .map((p) => (
                  <Cell
                    key={p.id}
                    fill={p.cv >= 0 ? "var(--green)" : "var(--copper)"}
                  />
                ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
export function OperationalChart({ projects }: { projects: Project[] }) {
  return (
    <Panel title="Entregas completadas y puntuales">
      <div style={{ height: 310 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={projects.map((p) => ({
              ...p,
              label: p.name.split(" · ")[0],
            }))}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--muted)", fontSize: 13 }}
            />
            <YAxis tick={{ fill: "var(--muted)", fontSize: 13 }} />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                color: "var(--text)",
              }}
            />
            <Legend />
            <Bar
              isAnimationActive={false}
              name="Completadas"
              dataKey="completed"
              fill="var(--mineral)"
              radius={[3, 3, 0, 0]}
            />
            <Bar
              isAnimationActive={false}
              name="Puntuales"
              dataKey="ontime"
              fill="var(--green)"
              radius={[3, 3, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="data-alternative">
        <summary>Consultar entregas por proyecto</summary>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Entregas por proyecto"
        >
          <table>
            <thead>
              <tr>
                <th>Proyecto</th>
                <th>Completadas</th>
                <th>Puntuales</th>
                <th>OTD</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.completed}</td>
                  <td>{p.ontime}</td>
                  <td>
                    {p.otd == null ? "No disponible" : number(p.otd, 1) + " %"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Panel>
  );
}
