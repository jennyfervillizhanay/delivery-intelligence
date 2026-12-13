import { Bookmark, Download, SlidersHorizontal, X } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { dateLabel } from "../api";
import type { Catalog, Filters, Preferences } from "../types";
import { defaultFilters } from "../types";
import { Modal } from "./ui";
import { DateField } from "./DateField";
export function FiltersBar({
  filters,
  setFilters,
  catalog,
  preferences,
  onSave,
  lockedProject,
  canExport = false,
}: {
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
  catalog?: Catalog;
  preferences: Preferences;
  onSave: () => void;
  lockedProject?: string;
  canExport?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const count = Object.entries(filters).filter(
    ([k, v]) => v !== defaultFilters[k as keyof Filters],
  ).length;
  const update = (key: keyof Filters, value: string) =>
    setFilters((f) => ({ ...f, [key]: value }));
  return (
    <>
      <div className="filter-bar">
        <div className="filter-main">
          <div className="period-filter">
            <DateField
              label="Desde"
              value={filters.start}
              onChange={(v) => update("start", v)}
            />
            <span>—</span>
            <DateField
              label="Hasta"
              value={filters.end}
              onChange={(v) => update("end", v)}
            />
          </div>
          <select
            aria-label="Filtrar por departamento"
            value={filters.department}
            onChange={(e) => update("department", e.target.value)}
          >
            <option value="">Departamento: todos</option>
            {catalog?.departments.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <select
            aria-label="Filtrar por proyecto"
            disabled={!!lockedProject}
            value={lockedProject || filters.project}
            onChange={(e) => update("project", e.target.value)}
          >
            <option value="">Todos los proyectos</option>
            {catalog?.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button className="button" onClick={() => setOpen(true)}>
            <SlidersHorizontal size={17} />
            Filtros{count ? " · " + count : ""}
          </button>
        </div>
        <div className="view-actions">
          {canExport && (
            <Link className="button primary" to="/informes">
              <Download size={17} />
              Exportar informe
            </Link>
          )}
          <button
            className="button"
            aria-label="Guardar vista"
            onClick={onSave}
          >
            <Bookmark size={17} />
            <span>Guardar vista</span>
          </button>
          {count > 0 && (
            <button
              className="text-link"
              onClick={() => setFilters(defaultFilters)}
            >
              Restablecer
            </button>
          )}
        </div>
      </div>
      {count > 0 && (
        <div className="filter-chips">
          {Object.entries(filters)
            .filter(([k, v]) => v !== defaultFilters[k as keyof Filters])
            .map(([k, v]) => (
              <button
                key={k}
                onClick={() =>
                  update(k as keyof Filters, defaultFilters[k as keyof Filters])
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
                      owner: "Responsable",
                      source: "Fuente",
                      cpi_min: "CPI mínimo",
                      cpi_max: "CPI máximo",
                    } as Record<string, string>
                  )[k]
                }
                :{" "}
                {k === "start" || k === "end"
                  ? dateLabel(v)
                  : catalog?.sources.find((s) => s.id === v)?.name || v}
                <X size={14} />
              </button>
            ))}
        </div>
      )}
      {open && (
        <Modal title="Filtros avanzados" onClose={() => setOpen(false)}>
          <div className="advanced-filters">
            <label>
              Programa
              <select
                aria-label="Programa"
                multiple
                value={filters.program ? filters.program.split(",") : []}
                onChange={(e) =>
                  update(
                    "program",
                    Array.from(e.target.selectedOptions)
                      .map((o) => o.value)
                      .join(","),
                  )
                }
              >
                {catalog?.programs.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Estado de seguimiento
              <select
                aria-label="Estado de seguimiento"
                multiple
                value={filters.status ? filters.status.split(",") : []}
                onChange={(e) =>
                  update(
                    "status",
                    Array.from(e.target.selectedOptions)
                      .map((o) => o.value)
                      .join(","),
                  )
                }
              >
                {catalog?.statuses.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Portafolio / programa
              <select
                aria-label="Filtrar por portafolio o programa"
                value={filters.program}
                onChange={(e) => update("program", e.target.value)}
              >
                <option value="">Todos los programas</option>
                {catalog?.programs.map((program) => (
                  <option key={program}>{program}</option>
                ))}
              </select>
            </label>
            <label>
              Responsable
              <select
                value={filters.owner}
                onChange={(e) => update("owner", e.target.value)}
              >
                <option value="">Todos los responsables</option>
                {catalog?.owners.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Fuente de datos
              <select
                value={filters.source}
                onChange={(e) => update("source", e.target.value)}
              >
                <option value="">Todas las fuentes</option>
                {catalog?.sources.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              CPI mínimo
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={filters.cpi_min}
                onChange={(e) => update("cpi_min", e.target.value)}
              />
            </label>
            <label>
              CPI máximo
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={filters.cpi_max}
                onChange={(e) => update("cpi_max", e.target.value)}
              />
            </label>
            <label>
              Moneda
              <select
                value={filters.currency}
                onChange={(e) => update("currency", e.target.value)}
              >
                {catalog?.currencies.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Vistas guardadas
              <select
                aria-label="Vistas guardadas"
                value=""
                onChange={(e) => {
                  const view = preferences.saved_views[Number(e.target.value)];
                  if (e.target.value !== "" && view)
                    setFilters({ ...defaultFilters, ...view.filters });
                }}
              >
                <option value="">Seleccionar vista</option>
                {preferences.saved_views.map((p, i) => (
                  <option key={i} value={i}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="small muted">
            Los importes son acumulados al corte final. Las entregas
            corresponden al periodo. La selección múltiple utiliza Ctrl/Cmd.
          </p>
          <div className="actions">
            <button
              className="button"
              onClick={() => setFilters(defaultFilters)}
            >
              Restablecer filtros
            </button>
            <button className="button primary" onClick={() => setOpen(false)}>
              Aplicar y cerrar
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
