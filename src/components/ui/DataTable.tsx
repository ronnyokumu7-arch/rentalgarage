// src/components/ui/DataTable.tsx
"use client";

import { useState, useEffect, useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  ColumnDef,
  SortingState,
} from "@tanstack/react-table";
import { ArrowUp, ArrowDown, ArrowsDownUp as ArrowUpDown } from "@phosphor-icons/react/ssr";
import Pagination from "./Pagination";
import ContextMenu from "./ContextMenu";

/* ──────────────────────────────────────────────────────────────────────
   Types
────────────────────────────────────────────────────────────────────── */

export interface RowAction<T> {
  label: string;
  icon?: React.ElementType;
  onClick: (item: T) => void;
  separator?: boolean;
  disabled?: boolean;
  variant?: "default" | "danger" | "primary";
}

/** Per-column overrides — attached to a ColumnDef via its `meta` field. */
export interface ColumnMeta {
  /** Fixed width in px for this column. Omit to let it flex/grow. */
  width?: number;
  /** Minimum width in px — protects flex columns from collapsing. */
  minWidth?: number;
  /** If true, this column takes the remaining space (overrides width). One per table recommended. */
  flex?: boolean;
  /** Text alignment. Defaults to left. */
  align?: "left" | "center" | "right";
  /** Hide the sort indicator (still sortable unless the column disables sorting). */
  hideSortIcon?: boolean;
}

export type TableDensity = "compact" | "default" | "comfortable";

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, any>[];
  loading?: boolean;
  /** Row click handler. Also used to open the actions menu when `rowActions` is present. */
  onRowClick?: (row: T) => void;
  enableSorting?: boolean;
  rowActions?: ((item: T) => RowAction<T>[]) | RowAction<T>[];
  getRowId?: (item: T) => string | number;
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  viewMode?: "desktop" | "mobile";

  /** Visual density. Default: "compact" (Vercel-style). */
  density?: TableDensity;
  /** Sticky header. Default: true. */
  stickyHeader?: boolean;
  /** Where the actions menu opens when the row is clicked. Default: "row" (right edge). */
  rowActionsTrigger?: "row" | "none";
  /** Empty-state placeholder text (optional — parents normally guard, but harmless if empty). */
  emptyMessage?: string;
  /** Hide the sort indicator globally (still sortable). */
  hideSortIcons?: boolean;
}

/* ──────────────────────────────────────────────────────────────────────
   Sizing helpers
────────────────────────────────────────────────────────────────────── */

const DEFAULT_COL_WIDTH = 160;
const FLEX_MIN = 240;

function getColMeta<T>(colDef: ColumnDef<T, any>): ColumnMeta {
  return (colDef.meta as ColumnMeta) || {};
}

function resolveColgroup<T>(
  columns: ColumnDef<T, any>[],
  tableAllColumns: any[]
): Array<{ id: string; width?: string; minWidth?: number; flex: boolean }> {
  const metaById = new Map<string, ColumnMeta>();
  for (const c of columns) {
    const id = (c as any).id ?? (c as any).accessorKey;
    if (id) metaById.set(String(id), getColMeta(c));
  }
  return tableAllColumns.map((c) => {
    const id = String(c.id);
    const meta = metaById.get(id) ?? {};
    const flex = meta.flex === true;
    const width = meta.width;
    return {
      id,
      width: flex ? undefined : `${width ?? DEFAULT_COL_WIDTH}px`,
      minWidth: meta.minWidth ?? (flex ? FLEX_MIN : undefined),
      flex,
    };
  });
}

/* ──────────────────────────────────────────────────────────────────────
   Density tokens
────────────────────────────────────────────────────────────────────── */

const densityMap: Record<
  TableDensity,
  {
    cellY: string;
    cellX: string;
    headY: string;
    text: string;
    headText: string;
  }
> = {
  compact: {
    // 13px above and below: rows sit about 20% taller than the old 8px (≈50px → 60px).
    cellY: "py-3.25",
    cellX: "px-4",
    headY: "py-2",
    text: "text-sm",
    headText: "text-xs",
  },
  default: {
    cellY: "py-3",
    cellX: "px-5",
    headY: "py-2.5",
    text: "text-sm",
    headText: "text-xs",
  },
  comfortable: {
    cellY: "py-4",
    cellX: "px-6",
    headY: "py-3.5",
    text: "text-base",
    headText: "text-sm",
  },
};

/* ──────────────────────────────────────────────────────────────────────
   Component
────────────────────────────────────────────────────────────────────── */

export default function DataTable<T>({
  data,
  columns,
  loading = false,
  onRowClick,
  enableSorting = true,
  rowActions,
  getRowId = (item: any) => item.id,
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
  viewMode = "desktop",
  density = "compact",
  stickyHeader = true,
  rowActionsTrigger = "row",
  hideSortIcons = false,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [openActionId, setOpenActionId] = useState<string | number | null>(null);
  const [menuPoint, setMenuPoint] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (openActionId === null) return;
    const stillPresent = data.some((d) => getRowId(d) === openActionId);
    if (!stillPresent) {
      setOpenActionId(null);
      setMenuPoint(null);
    }
  }, [data, openActionId, getRowId]);

  const closeMenu = () => {
    setOpenActionId(null);
    setMenuPoint(null);
  };

  /**
   * Opens the actions menu at the pointer. A left click on the row that already has the menu open closes it;
   * a right-click always (re)opens it where the pointer is.
   */
  const openActionsForRow = (item: T, x: number, y: number, toggle: boolean) => {
    if (!rowActions) return;
    const id = getRowId(item);
    if (toggle && openActionId === id) {
      closeMenu();
      return;
    }
    const acts = typeof rowActions === "function" ? rowActions(item) : rowActions || [];
    if (acts.length === 0) return;
    setOpenActionId(id);
    setMenuPoint({ x, y });
  };

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableSorting,
    manualPagination: true,
  });

  const colgroup = useMemo(() => {
    const tableCols = table.getAllColumns();
    return resolveColgroup(columns, tableCols);
  }, [table, columns]);

  const d = densityMap[density];

  if (loading) {
    return (
      <div className="border border-[var(--color-surface-border)] rounded-ui bg-[var(--color-surface)] overflow-hidden">
        <div className="p-12 flex flex-col items-center justify-center text-[var(--color-ink-muted)]">
          <div className="w-8 h-8 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm">Loading data...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="border border-[var(--color-surface-border)] bg-[var(--color-surface)] flex flex-col shadow-[var(--shadow-card)]">
        <div className="overflow-x-auto -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8">
          <table className="w-full table-fixed text-left">
            <colgroup>
              {colgroup.map((c) => (
                <col
                  key={c.id}
                  style={{
                    width: c.flex ? undefined : c.width,
                    minWidth: c.flex ? c.minWidth : undefined,
                  }}
                />
              ))}
            </colgroup>
            {/* ✅ Subtle header band restored — distinguishes the header row from content */}
            <thead
              className={`text-[var(--color-ink-muted)] ${stickyHeader ? "sticky top-0 z-10" : ""} ${d.headText} uppercase tracking-wide bg-[var(--color-surface-hover)]/60 border-b border-[var(--color-surface-border)]`}
            >
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    const meta = (header.column.columnDef.meta as ColumnMeta) || {};
                    const align = meta.align ?? "left";
                    const alignCls =
                      align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left";
                    const showIndicator =
                      canSort && !hideSortIcons && !meta.hideSortIcon && (sorted === "asc" || sorted === "desc");
                    return (
                      <th
                        key={header.id}
                        className={`${d.headY} ${d.cellX} font-medium whitespace-nowrap ${alignCls} ${
                          canSort
                            ? "cursor-pointer select-none hover:text-[var(--color-ink)] transition-colors group"
                            : ""
                        }`}
                        onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      >
                        <div
                          className={`flex items-center gap-1.5 ${align === "right" ? "justify-end" : align === "center" ? "justify-center" : ""}`}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {canSort && (
                            <span
                              className={`text-[var(--color-ink-subtle)] transition-opacity ${showIndicator ? "opacity-100" : "opacity-0 group-hover:opacity-60"}`}
                            >
                              {sorted === "asc" ? (
                                <ArrowUp size={12} aria-hidden="true" />
                              ) : sorted === "desc" ? (
                                <ArrowDown size={12} aria-hidden="true" />
                              ) : (
                                <ArrowUpDown size={12} aria-hidden="true" />
                              )}
                            </span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[var(--color-surface-border)]/60">
              {table.getRowModel().rows.map((row) => {
                const item = row.original;
                const isInteractive = !!onRowClick || (!!rowActions && rowActionsTrigger === "row");
                return (
                  <tr
                    key={row.id}
                    data-row-actions={getRowId(item)}
                    className={`transition-colors group hover:bg-[var(--color-surface-hover)]/60 ${isInteractive ? "cursor-pointer" : ""} ${
                      openActionId === getRowId(item) ? "bg-[var(--color-surface-hover)]/60" : ""
                    }`}
                    onClick={(e) => {
                      if (!isInteractive) return;
                      if (onRowClick) {
                        onRowClick(item);
                      } else if (rowActions && rowActionsTrigger === "row") {
                        openActionsForRow(item, e.clientX, e.clientY, true);
                      }
                    }}
                    onContextMenu={(e) => {
                      // Right-click opens the same actions menu at the pointer (rows without actions keep the browser menu).
                      if (!rowActions) return;
                      const acts = typeof rowActions === "function" ? rowActions(item) : rowActions;
                      if (!acts || acts.length === 0) return;
                      e.preventDefault();
                      openActionsForRow(item, e.clientX, e.clientY, false);
                    }}
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = (cell.column.columnDef.meta as ColumnMeta) || {};
                      const align = meta.align ?? "left";
                      const alignCls =
                        align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left";
                      return (
                        <td
                          key={cell.id}
                          className={`${d.cellY} ${d.cellX} ${d.text} text-[var(--color-ink)] ${alignCls} truncate`}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && onPageChange && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={onPageChange}
            viewMode={viewMode}
          />
        )}
      </div>

      {(() => {
        const item = openActionId !== null ? data.find((d) => getRowId(d) === openActionId) : undefined;
        const actions = item && rowActions ? (typeof rowActions === "function" ? rowActions(item) : rowActions) : [];
        return (
          <ContextMenu
            key={menuPoint ? `${openActionId}-${menuPoint.x}-${menuPoint.y}` : "closed"}
            point={item ? menuPoint : null}
            onClose={closeMenu}
            ignoreSelector={openActionId !== null ? `[data-row-actions="${openActionId}"]` : undefined}
            items={actions.map((action) => ({
              label: action.label,
              icon: action.icon,
              variant: action.variant,
              disabled: action.disabled,
              separator: action.separator,
              onSelect: () => item && action.onClick(item),
            }))}
          />
        );
      })()}
    </>
  );
}
