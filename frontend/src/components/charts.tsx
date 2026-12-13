import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { money, number } from "../api";
import type { History, Project } from "../types";
import { Empty, Panel } from "./ui";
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

  const series = [
    { key: "ev", label: "EV · Valor ganado", color: "var(--evm-ev)" },
    { key: "pv", label: "PV · Valor planificado", color: "var(--evm-pv)" },
    { key: "ac", label: "AC · Coste real", color: "var(--evm-ac)" },
  ];

  const formatter = new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  });

  function toggleSeries(key: string) {
    setVisible((previous) =>
      previous.includes(key)
        ? previous.length > 1
          ? previous.filter((item) => item !== key)
          : previous
        : [...previous, key],
    );
  }

  return (
    <Panel
      title="Tendencia del valor ganado"
      className="evm-panel evm-corporate"
      action={
        <div className="segmented">
          {["Mensual", "Acumulado"].map((item) => (
            <button
              key={item}
              aria-pressed={mode === item}
              onClick={() => setMode(item)}
            >
              {item}
            </button>
          ))}
        </div>
      }
    >
      {!points.length ? (
        <Empty>No hay datos en el periodo seleccionado.</Empty>
      ) : (
        <>
          <div className="evm-corporate-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={points}
                margin={{ top: 12, right: 12, bottom: 4, left: 0 }}
              >
                <defs>
                  <linearGradient
                    id="delivery-earned-gradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--evm-ev)"
                      stopOpacity={0.22}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--evm-ev)"
                      stopOpacity={0.015}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeWidth={0.8}
                />

                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                  tickMargin={10}
                  tickFormatter={(value) => {
                    const date = new Date(value);
                    return Number.isNaN(date.getTime())
                      ? String(value)
                      : date.toLocaleDateString("es-ES", {
                          month: "short",
                          timeZone: "UTC",
                        });
                  }}
                />

                <YAxis
                  width={52}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                  tickFormatter={(value) =>
                    new Intl.NumberFormat("es-ES", {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    }).format(value)
                  }
                />

                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                    fontSize: 12,
                    color: "var(--text)",
                  }}
                  labelStyle={{
                    color: "var(--text)",
                    fontWeight: 600,
                  }}
                  formatter={(value) => formatter.format(Number(value))}
                />

                <Area
                  type="monotone"
                  dataKey="pv"
                  name="Valor planificado"
                  stroke="var(--evm-pv)"
                  strokeWidth={1.6}
                  strokeDasharray="5 4"
                  fill="none"
                  hide={!visible.includes("pv")}
                  isAnimationActive={false}
                  connectNulls={false}
                />

                <Area
                  type="monotone"
                  dataKey="ac"
                  name="Coste real"
                  stroke="var(--evm-ac)"
                  strokeWidth={1.6}
                  strokeDasharray="2 4"
                  fill="none"
                  hide={!visible.includes("ac")}
                  isAnimationActive={false}
                  connectNulls={false}
                />

                <Area
                  type="monotone"
                  dataKey="ev"
                  name="Valor ganado"
                  stroke="var(--evm-ev)"
                  strokeWidth={2.6}
                  fill="url(#delivery-earned-gradient)"
                  hide={!visible.includes("ev")}
                  isAnimationActive={false}
                  connectNulls={false}
                  dot={{
                    r: 3,
                    fill: "var(--surface)",
                    stroke: "var(--evm-ev)",
                    strokeWidth: 1.8,
                  }}
                  activeDot={{
                    r: 5,
                    fill: "var(--evm-ev)",
                    stroke: "var(--surface)",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="evm-corporate-legend">
            {series.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={visible.includes(item.key)}
                onClick={() => toggleSeries(item.key)}
              >
                <span
                  className={"evm-series evm-series-" + item.key}
                  style={{ borderColor: item.color }}
                />
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}

const portfolioColors: Record<string, string> = {
  "En curso": "var(--portfolio-active)",
  Planificado: "var(--portfolio-planned)",
  "En riesgo": "var(--portfolio-risk)",
  "Con desviación": "var(--portfolio-warning)",
  Cerrado: "var(--portfolio-closed)",
};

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
                {data.map((d) => (
                  <Cell
                    key={d.name}
                    fill={portfolioColors[d.name] ?? "var(--mineral)"}
                  />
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
          {data.map((d) => (
            <button key={d.name} onClick={() => onSelect(d.name)}>
              <i
                style={{
                  background: portfolioColors[d.name] ?? "var(--mineral)",
                }}
              />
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

export function PerformanceChart({ history }: { history: History[] }) {
  const [mode, setMode] = useState("both");
  return (
    <Panel
      title="Evolución del rendimiento"
      action={
        <select
          aria-label="Series de rendimiento"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option value="both">CPI y SPI</option>
          <option value="cpi">CPI</option>
          <option value="spi">SPI</option>
        </select>
      }
    >
      <div className="performance-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={history}
            margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="date"
              tickFormatter={(v) =>
                new Date(v).toLocaleDateString("es-ES", {
                  month: "short",
                  timeZone: "Europe/Madrid",
                })
              }
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              tickLine={false}
            />
            <YAxis
              width={48}
              domain={[
                (min: number) => Math.min(0.8, Math.floor(min * 10) / 10),
                (max: number) => Math.max(1.2, Math.ceil(max * 10) / 10),
              ]}
              tickFormatter={(v) => number(v)}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              tickLine={false}
            />
            <ReferenceLine y={1} stroke="var(--muted)" strokeDasharray="4 4" />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                color: "var(--text)",
              }}
              formatter={(v) => number(Number(v))}
              labelFormatter={(v) =>
                new Date(String(v)).toLocaleDateString("es-ES", {
                  month: "long",
                  year: "numeric",
                  timeZone: "Europe/Madrid",
                })
              }
            />
            <Legend />
            <Line
              hide={mode === "spi"}
              type="monotone"
              dataKey="cpi"
              name="CPI"
              stroke="var(--evm-ev)"
              strokeWidth={2.5}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
            <Line
              hide={mode === "cpi"}
              type="monotone"
              dataKey="spi"
              name="SPI"
              stroke="var(--evm-ac)"
              strokeWidth={2}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
