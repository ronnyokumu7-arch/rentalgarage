// src/components/ui/DataTable.tsx
"use client";

import { Fragment, useState, useEffect, useMemo } from "react";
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
import OverlayPortal from "./OverlayPortal";
import OverlayBackdrop from "./OverlayBackdrop";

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
    cellY: "py-2",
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
  const [dropdownPos, setDropdownPos] = useState<{ top: number; right: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!openActionId) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const isInsideTrigger = target.closest(`[data-row-actions="${openActionId}"]`);
      const isInsideMenu = target.closest(`[data-dropdown-menu="${openActionId}"]`);
      if (!isInsideTrigger && !isInsideMenu) {
        setOpenActionId(null);
        setDropdownPos(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [openActionId]);

  useEffect(() => {
    if (openActionId === null) return;
    const close = () => {
      setOpenActionId(null);
      setDropdownPos(null);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [openActionId]);

  useEffect(() => {
    if (openActionId === null) return;
    const stillPresent = data.some((d) => getRowId(d) === openActionId);
    if (!stillPresent) {
      setOpenActionId(null);
      setDropdownPos(null);
    }
  }, [data, openActionId, getRowId]);

  /** Opens the actions menu anchored to the clicked row (right edge). */
  const openActionsForRow = (item: T, rowEl: HTMLElement | null) => {
    if (!rowActions) return;
    const id = getRowId(item);
    if (openActionId === id) {
      setOpenActionId(null);
      setDropdownPos(null);
      return;
    }

    const acts = typeof rowActions === "function" ? rowActions(item) : rowActions || [];
    if (acts.length === 0) return;
    const separators = acts.filter((a) => a.separator).length;
    const estHeight = acts.length * 41 + separators * 9 + 8;

    let rect: DOMRect | null = rowEl?.getBoundingClientRect() ?? null;
    if (!rect) {
      const w = window.innerWidth,
        h = window.innerHeight;
      rect = new DOMRect(w / 2, h / 2, 0, 0);
    }
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow < estHeight + 12 ? Math.max(8, rect.top - estHeight - 8) : rect.bottom + 8;
    const right = Math.max(8, window.innerWidth - rect.right);

    setOpenActionId(id);
    setDropdownPos({ top, right });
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
                    className={`transition-colors group hover:bg-[var(--color-surface-hover)]/60 ${isInteractive ? "cursor-pointer" : ""}`}
                    onClick={(e) => {
                      if (!isInteractive) return;
                      if (onRowClick) {
                        onRowClick(item);
                      } else if (rowActions && rowActionsTrigger === "row") {
                        openActionsForRow(item, e.currentTarget as HTMLElement);
                      }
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

      {mounted && openActionId !== null && dropdownPos && rowActions && (
        <OverlayPortal
          onClose={() => {
            setOpenActionId(null);
            setDropdownPos(null);
          }}
          lockScroll={false}
        >
          <>
            <OverlayBackdrop
              onDismiss={() => {
                setOpenActionId(null);
                setDropdownPos(null);
              }}
              zIndexClassName="z-[9998]"
            />
            <div
              data-dropdown-menu={openActionId}
              className="fixed z-[9999] w-56 bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-[var(--shadow-dropdown)] overflow-hidden animate-in fade-in zoom-in-95 duration-100"
              style={{ top: dropdownPos.top, right: dropdownPos.right }}
              onClick={(e) => e.stopPropagation()}
            >
              {(() => {
                const item = data.find((d) => getRowId(d) === openActionId);
                if (!item) return null;
                const actions = typeof rowActions === "function" ? rowActions(item) : rowActions || [];
                return actions.map((action, index) => (
                  <Fragment key={`${action.label}-${index}`}>
                    {action.separator && index > 0 && <div className="h-px bg-[var(--color-surface-border)] my-1" />}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setOpenActionId(null);
                        setDropdownPos(null);
                        if (typeof action.onClick === "function") action.onClick(item);
                      }}
                      disabled={action.disabled}
                      className={`w-full flex items-center gap-2 px-4 py-2.5 text-xs font-medium transition-colors ${
                        action.disabled
                          ? "text-[var(--color-ink-subtle)] cursor-not-allowed"
                          : action.variant === "danger"
                            ? "text-[var(--color-danger-text)] hover:bg-[var(--color-danger-bg)]"
                            : action.variant === "primary"
                              ? "text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10"
                              : "text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]"
                      }`}
                    >
                      {action.icon && <action.icon size={14} aria-hidden="true" />}
                      {action.label}
                    </button>
                  </Fragment>
                ));
              })()}
            </div>
          </>
        </OverlayPortal>
      )}
    </>
  );
}
