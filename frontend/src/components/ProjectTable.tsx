import type {
  ColumnDef,
  RowSelectionState,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Folder,
  MoreHorizontal,
  Search,
  Settings2,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { dateLabel, download, money, number } from "../api";
import type { Filters, Project } from "../types";
import { defaultFilters } from "../types";
import { Empty, Modal, Status } from "./ui";
const numeric = [
  "bac",
  "ac",
  "cpi",
  "spi",
  "cv",
  "sv",
  "otd",
  "planned_pct",
  "actual_pct",
  "progress_variance",
];
export default function ProjectTable({
  projects,
  compact = false,
  canExport = false,
  filters = defaultFilters,
}: {
  projects: Project[];
  compact?: boolean;
  canExport?: boolean;
  filters?: Filters;
}) {
  const [sorting, setSorting] = useState<SortingState>([]),
    [search, setSearch] = useState(""),
    [selection, setSelection] = useState<RowSelectionState>({}),
    [columnsOpen, setColumnsOpen] = useState(false),
    [detail, setDetail] = useState<Project | null>(null),
    [error, setError] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const [visibility, setVisibility] = useState<VisibilityState>(
    compact
      ? {
          department: false,
          operational_status: false,
          health: false,
          bac: false,
          ac: false,
          sv: false,
          otd: false,
          planned_pct: false,
          actual_pct: false,
          progress_variance: false,
        }
      : { progress: false },
  );
  const columns = useMemo<ColumnDef<Project>[]>(
    () => [
      ...(!compact
        ? [
            {
              id: "select",
              size: 42,
              header: ({
                table,
              }: {
                table: ReturnType<typeof useReactTable<Project>>;
              }) => (
                <input
                  type="checkbox"
                  aria-label="Seleccionar resultados"
                  checked={table.getIsAllRowsSelected()}
                  onChange={table.getToggleAllRowsSelectedHandler()}
                />
              ),
              cell: ({
                row,
              }: {
                row: {
                  original: Project;
                  getIsSelected: () => boolean;
                  getToggleSelectedHandler: () => (event: unknown) => void;
                };
              }) => (
                <input
                  type="checkbox"
                  aria-label={"Seleccionar " + row.original.name}
                  checked={row.getIsSelected()}
                  onChange={row.getToggleSelectedHandler()}
                />
              ),
            },
          ]
        : []),
      {
        accessorKey: "name",
        header: "Proyecto",
        size: compact ? 230 : 280,
        cell: ({ row }) => (
          <Link className="project-link" to={"/proyectos/" + row.original.id}>
            <Folder size={18} />
            <span>
              <b>{row.original.name}</b>
              {!compact && (
                <small>
                  {row.original.id} · {row.original.owner}
                </small>
              )}
            </span>
          </Link>
        ),
      },
      { accessorKey: "department", header: "Departamento", size: 180 },
      {
        accessorKey: "operational_status",
        header: "Estado operativo",
        size: 145,
        cell: ({ row }) => <Status value={row.original.operational_status} />,
      },
      {
        accessorKey: "health",
        header: "Salud",
        size: 145,
        cell: ({ row }) => <Status value={row.original.health} />,
      },
      {
        id: "progress",
        header: "Avance planificado / real",
        size: 170,
        cell: ({ row }) => (
          <div className="dual-progress">
            <div>
              <span>P {number(row.original.planned_pct, 1)} %</span>
              <div className="track planned">
                <i
                  style={{
                    width: Math.min(row.original.planned_pct ?? 0, 100) + "%",
                  }}
                />
              </div>
            </div>
            <div>
              <span>R {number(row.original.actual_pct, 1)} %</span>
              <div className="track">
                <i
                  style={{
                    width: Math.min(row.original.actual_pct ?? 0, 100) + "%",
                  }}
                />
              </div>
            </div>
          </div>
        ),
      },
      ...(["planned_pct", "actual_pct", "progress_variance"] as const).map(
        (key) => ({
          accessorKey: key,
          header: {
            planned_pct: "Planificado",
            actual_pct: "Real",
            progress_variance: "Desviación (p. p.)",
          }[key],
          size: key === "progress_variance" ? 160 : 120,
          cell: ({ row }: { row: { original: Project } }) =>
            number(row.original[key], 1) +
            (key === "progress_variance" ? "" : " %"),
        }),
      ),
      ...(["bac", "ac", "cv", "sv"] as const).map((key) => ({
        accessorKey: key,
        header: { bac: "Presupuesto", ac: "Coste real", cv: "CV", sv: "SV" }[
          key
        ],
        size: 150,
        cell: ({ row }: { row: { original: Project } }) =>
          money(row.original[key], row.original.currency),
      })),
      ...(["cpi", "spi"] as const).map((key) => ({
        accessorKey: key,
        header: key.toUpperCase(),
        size: 85,
        cell: ({ row }: { row: { original: Project } }) => (
          <span
            className={
              "ratio " +
              (row.original[key] == null
                ? "neutral"
                : row.original[key]! < 0.9
                  ? "risk"
                  : row.original[key]! < 1
                    ? "warn"
                    : "good")
            }
          >
            {row.original[key] == null ? "—" : number(row.original[key])}
          </span>
        ),
      })),
      {
        accessorKey: "otd",
        header: "OTD",
        size: 110,
        cell: ({ row }) =>
          row.original.otd == null ? "—" : number(row.original.otd, 1) + " %",
      },
      {
        id: "actions",
        header: "Detalle",
        size: 64,
        enableSorting: false,
        cell: ({ row }) => (
          <button
            className="icon-button"
            aria-label={"Acciones de " + row.original.name}
            onClick={() => setDetail(row.original)}
          >
            <MoreHorizontal size={19} />
          </button>
        ),
      },
    ],
    [compact],
  );
  const table = useReactTable({
    data: projects,
    columns,
    state: {
      sorting,
      globalFilter: search,
      columnVisibility: visibility,
      rowSelection: selection,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    onColumnVisibilityChange: setVisibility,
    onRowSelectionChange: setSelection,
    getRowId: (r) => r.id,
    enableRowSelection: true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: compact ? 4 : 8 } },
  });
  const exportRows = async () => {
    const selected = table.getFilteredSelectedRowModel().rows;
    const rows = selected.length ? selected : table.getFilteredRowModel().rows;
    if (!rows.length) return;
    try {
      await download(
        "/reports/csv?" +
          new URLSearchParams({
            ...filters,
            project: rows.map((r) => r.original.id).join(","),
            report_type: "financial",
          }),
        "portafolio-seleccion.csv",
      );
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <>
      {!compact && (
        <div className="table-toolbar">
          <label className="input-icon">
            <Search size={18} />
            <input
              aria-label="Buscar en el portafolio"
              placeholder="Buscar en los resultados…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="actions-inline">
            <button className="button" onClick={() => setColumnsOpen(true)}>
              <Settings2 size={17} />
              Columnas
            </button>
            {canExport && (
              <button
                className="button"
                onClick={exportRows}
                disabled={!table.getFilteredRowModel().rows.length}
              >
                <Download size={17} />
                Exportar{" "}
                {table.getFilteredSelectedRowModel().rows.length
                  ? "selección"
                  : "resultados"}
              </button>
            )}
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="table-navigation">
        <span>
          {compact ? "Vista resumida" : "Resultados analíticos"} · Desplaza para
          consultar todas las columnas
        </span>
        <div>
          <button
            className="icon-button"
            aria-label="Ver columnas anteriores"
            onClick={() =>
              scroll.current?.scrollBy({ left: -420, behavior: "smooth" })
            }
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="icon-button"
            aria-label="Ver columnas siguientes"
            onClick={() =>
              scroll.current?.scrollBy({ left: 420, behavior: "smooth" })
            }
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div
        ref={scroll}
        className="table-scroll analytic-table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Tabla de rendimiento, desplazamiento horizontal"
        onKeyDown={(e) => {
          if (
            e.target === e.currentTarget &&
            ["ArrowLeft", "ArrowRight"].includes(e.key)
          ) {
            e.preventDefault();
            e.currentTarget.scrollBy({
              left: e.key === "ArrowRight" ? 200 : -200,
            });
          }
        }}
      >
        <table
          className={"project-table " + (compact ? "compact" : "")}
          style={{ width: table.getTotalSize(), minWidth: "100%" }}
        >
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((h) => (
                  <th
                    key={h.id}
                    style={{
                      width: h.getSize(),
                      left:
                        h.column.id === "name" ? (compact ? 0 : 42) : undefined,
                    }}
                    className={
                      (numeric.includes(h.column.id) ? "numeric " : "") +
                      (h.column.id === "name"
                        ? "sticky-name"
                        : h.column.id === "select"
                          ? "sticky-select"
                          : "")
                    }
                    aria-sort={
                      h.column.getIsSorted() === "asc"
                        ? "ascending"
                        : h.column.getIsSorted() === "desc"
                          ? "descending"
                          : undefined
                    }
                  >
                    {h.column.getCanSort() ? (
                      <button
                        onClick={h.column.getToggleSortingHandler()}
                        aria-label={"Ordenar por " + h.column.columnDef.header}
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        <ArrowDownUp size={13} />
                      </button>
                    ) : (
                      flexRender(h.column.columnDef.header, h.getContext())
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} data-selected={row.getIsSelected()}>
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    style={{
                      left:
                        cell.column.id === "name"
                          ? compact
                            ? 0
                            : 42
                          : undefined,
                    }}
                    className={
                      (numeric.includes(cell.column.id) ? "numeric " : "") +
                      (cell.column.id === "name"
                        ? "sticky-name"
                        : cell.column.id === "select"
                          ? "sticky-select"
                          : "")
                    }
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!table.getRowModel().rows.length && (
        <Empty>No hay proyectos con estos criterios.</Empty>
      )}
      {!compact && (
        <div className="pagination">
          <span>
            {table.getFilteredRowModel().rows.length} proyectos ·{" "}
            {table.getFilteredSelectedRowModel().rows.length} seleccionados ·
            Página {table.getState().pagination.pageIndex + 1} de{" "}
            {Math.max(1, table.getPageCount())}
          </span>
          <div>
            <button
              className="icon-button"
              aria-label="Página anterior"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft size={19} />
            </button>
            <button
              className="icon-button"
              aria-label="Página siguiente"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>
      )}
      {columnsOpen && (
        <Modal
          title="Columnas del portafolio"
          onClose={() => setColumnsOpen(false)}
        >
          <div className="column-options">
            {table
              .getAllLeafColumns()
              .filter((c) => !["name", "select", "actions"].includes(c.id))
              .map((c) => (
                <label key={c.id}>
                  <input
                    type="checkbox"
                    checked={c.getIsVisible()}
                    onChange={c.getToggleVisibilityHandler()}
                  />
                  {String(c.columnDef.header)}
                </label>
              ))}
          </div>
        </Modal>
      )}
      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)} drawer>
          <div className="project-meta">
            <span>{detail.id}</span>
            <Status value={detail.operational_status} />
            <Status value={detail.health} />
          </div>
          <dl className="definition">
            <dt>Estado operativo</dt>
            <dd>{detail.operational_status}</dd>
            <dt>Salud analítica</dt>
            <dd>{detail.health}</dd>
            <dt>Fecha de corte</dt>
            <dd>{dateLabel(detail.date)}</dd>
            <dt>Presupuesto</dt>
            <dd>{money(detail.bac, detail.currency)}</dd>
            <dt>Valor planificado</dt>
            <dd>{money(detail.pv, detail.currency)}</dd>
            <dt>Valor ganado</dt>
            <dd>{money(detail.ev, detail.currency)}</dd>
            <dt>Coste real</dt>
            <dd>{money(detail.ac, detail.currency)}</dd>
            <dt>CPI / SPI</dt>
            <dd>
              {number(detail.cpi)} / {number(detail.spi)}
            </dd>
            <dt>Avance planificado</dt>
            <dd>{number(detail.planned_pct, 1)} %</dd>
            <dt>Avance real</dt>
            <dd>{number(detail.actual_pct, 1)} %</dd>
            <dt>Desviación de avance</dt>
            <dd>{number(detail.progress_variance, 1)} p. p.</dd>
            <dt>Procedencia</dt>
            <dd>{detail.source}</dd>
          </dl>
          <Link className="button primary" to={"/proyectos/" + detail.id}>
            Abrir ficha analítica
          </Link>
        </Modal>
      )}
    </>
  );
}
