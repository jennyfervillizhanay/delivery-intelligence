import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
} from "@tanstack/react-table";
import type {
  ColumnDef,
  SortingState,
  VisibilityState,
} from "@tanstack/react-table";
import {
  Folder,
  ChevronLeft,
  ChevronRight,
  Settings2,
  Search,
} from "lucide-react";
import type { Project } from "../types";
import { number, money } from "../api";
import { Status, Empty } from "./ui";
export default function ProjectTable({
  projects,
  compact = false,
}: {
  projects: Project[];
  compact?: boolean;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [search, setSearch] = useState("");
  const [showColumns, setShowColumns] = useState(false);
  const [visibility, setVisibility] = useState<VisibilityState>({
    department: !compact,
    bac: !compact,
    ac: !compact,
    otd: !compact,
  });
  const columns = useMemo<ColumnDef<Project>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Proyecto",
        cell: ({ row }) => (
          <Link className="project-link" to={"/proyectos/" + row.original.id}>
            <Folder size={17} />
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
      { accessorKey: "department", header: "Departamento" },
      {
        accessorKey: "status",
        header: "Estado",
        cell: ({ getValue }) => <Status value={String(getValue())} />,
      },
      {
        id: "progress",
        header: "Avance plan / real",
        cell: ({ row }) => (
          <div className="progress-cell">
            <span>
              {number(row.original.planned_pct, 0)} /{" "}
              {number(row.original.actual_pct, 0)} %
            </span>
            <div className="track">
              <i
                style={{
                  width: Math.min(row.original.actual_pct || 0, 100) + "%",
                }}
              />
            </div>
          </div>
        ),
      },
      ...(["bac", "ac"] as const).map((key) => ({
        accessorKey: key,
        header: key === "bac" ? "Presupuesto" : "Coste real",
        cell: ({ row }: { row: { original: Project } }) =>
          money(row.original[key], row.original.currency),
      })),
      ...(["cpi", "spi"] as const).map((key) => ({
        accessorKey: key,
        header: key.toUpperCase(),
        cell: ({ row }: { row: { original: Project } }) => (
          <span
            className={
              "ratio " +
              (row.original[key] == null
                ? ""
                : row.original[key]! >= 1
                  ? "good"
                  : row.original[key]! < 0.95
                    ? "risk"
                    : "warn")
            }
          >
            {row.original[key] == null ? "—" : number(row.original[key])}
          </span>
        ),
      })),
      ...(["cv", "sv"] as const).map((key) => ({
        accessorKey: key,
        header: key.toUpperCase(),
        cell: ({ row }: { row: { original: Project } }) =>
          money(row.original[key], row.original.currency),
      })),
      {
        accessorKey: "otd",
        header: "OTD",
        cell: ({ getValue }) =>
          getValue() == null ? "—" : number(Number(getValue()), 1) + " %",
      },
    ],
    [compact],
  );
  const table = useReactTable({
    data: projects,
    columns,
    state: { sorting, globalFilter: search, columnVisibility: visibility },
    onSortingChange: setSorting,
    onGlobalFilterChange: setSearch,
    onColumnVisibilityChange: setVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: compact ? 4 : 8 } },
  });
  return (
    <>
      {!compact && (
        <div className="table-toolbar">
          <label className="input-icon">
            <Search size={16} />
            <input
              aria-label="Buscar en el portafolio"
              placeholder="Buscar por proyecto, estado o departamento…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="popover-anchor">
            <button
              className="button"
              onClick={() => setShowColumns(!showColumns)}
              aria-expanded={showColumns}
            >
              <Settings2 size={16} /> Columnas
            </button>
            {showColumns && (
              <div className="popover columns">
                {table
                  .getAllLeafColumns()
                  .filter((c) => c.id !== "name")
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
            )}
          </div>
        </div>
      )}
      <div className="table-scroll">
        <table className={compact ? "project-table compact" : "project-table"}>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((h) => (
                  <th key={h.id}>
                    <button
                      onClick={h.column.getToggleSortingHandler()}
                      aria-label={"Ordenar por " + h.column.columnDef.header}
                    >
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {h.column.getIsSorted() === "asc"
                        ? " ↑"
                        : h.column.getIsSorted() === "desc"
                          ? " ↓"
                          : ""}
                    </button>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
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
            {table.getFilteredRowModel().rows.length} proyectos · Página{" "}
            {table.getState().pagination.pageIndex + 1} de{" "}
            {Math.max(1, table.getPageCount())}
          </span>
          <div>
            <button
              className="icon-button"
              aria-label="Página anterior"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              className="icon-button"
              aria-label="Página siguiente"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
