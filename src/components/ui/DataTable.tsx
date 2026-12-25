// src/components/ui/DataTable.tsx
"use client";

import { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  ColumnDef,
  SortingState,
  VisibilityState,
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
  /** Hide this column while the table is narrower than this many px (see HIDE_BELOW in ui/tableColumns). */
  hideBelow?: number;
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
  /** A row to mark and scroll into view, e.g. the contract a link points at. */
  highlightRowId?: string | number | null;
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
  /**
   * "row" (default): a click marks the row (click it again, or another row, to change that) and a
   * right-click opens the actions menu. "none": rows don't react to clicks for actions.
   */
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

function columnId<T>(c: ColumnDef<T, any>): string | undefined {
  const id = (c as any).id ?? (c as any).accessorKey;
  return id === undefined ? undefined : String(id);
}

/**
 * Marks the text that is cut off ("…") with a title, so hovering it shows the
 * whole value in the app's tooltip (ui/TitleTooltips). Only the innermost cut
 * piece is marked, e.g. the email under a name, not the whole cell.
 */
function markCutText(table: HTMLTableElement) {
  table.querySelectorAll("[data-auto-title]").forEach((el) => {
    el.removeAttribute("title");
    el.removeAttribute("data-auto-title");
  });
  table.querySelectorAll<HTMLTableCellElement>("tbody td").forEach((td) => {
    const cut = [td, ...td.querySelectorAll<HTMLElement>("*")].filter(
      (el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible"
    );
    for (const el of cut) {
      if (cut.some((other) => other !== el && el.contains(other))) continue;
      if (el.hasAttribute("title") || el.closest("[title]")) continue;
      const text = el.innerText.replace(/\s*\n+\s*/g, " · ").trim();
      if (!text) continue;
      el.setAttribute("title", text);
      el.setAttribute("data-auto-title", "");
    }
  });
}

function resolveColgroup<T>(
  columns: ColumnDef<T, any>[],
  tableAllColumns: any[]
): Array<{ id: string; width?: string; minWidth?: number; flex: boolean }> {
  const metaById = new Map<string, ColumnMeta>();
  for (const c of columns) {
    const id = columnId(c);
    if (id) metaById.set(id, getColMeta(c));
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
  highlightRowId = null,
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
  const boxRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  /** The table's own width; null until measured (then every column shows). */
  const [boxWidth, setBoxWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    setBoxWidth(box.clientWidth);
    const ro = new ResizeObserver(([entry]) => setBoxWidth(Math.round(entry.contentRect.width)));
    ro.observe(box);
    return () => ro.disconnect();
  }, [loading]);

  const columnVisibility = useMemo<VisibilityState>(() => {
    const vis: VisibilityState = {};
    for (const c of columns) {
      const id = columnId(c);
      const below = getColMeta(c).hideBelow;
      if (id && below !== undefined) vis[id] = boxWidth === null || boxWidth >= below;
    }
    return vis;
  }, [columns, boxWidth]);

  useEffect(() => {
    if (openActionId === null) return;
    const stillPresent = data.some((d) => getRowId(d) === openActionId);
    if (!stillPresent) {
      setOpenActionId(null);
      setMenuPoint(null);
    }
  }, [data, openActionId, getRowId]);

  // The marked row: starts as the one a link points at; a click marks a row, clicking it again clears it.
  const [selectedId, setSelectedId] = useState<string | number | null>(highlightRowId);
  useEffect(() => setSelectedId(highlightRowId), [highlightRowId]);
  // Compared as text so "5" (from a link) matches 5.
  const isHighlighted = (item: T) => selectedId != null && String(getRowId(item)) === String(selectedId);
  const toggleSelected = (item: T) => {
    const id = getRowId(item);
    setSelectedId((cur) => (cur != null && String(cur) === String(id) ? null : id));
  };
  const highlightOnPage = highlightRowId != null && data.some((d) => String(getRowId(d)) === String(highlightRowId));
  useEffect(() => {
    if (!highlightOnPage) return;
    const row = boxRef.current?.querySelector<HTMLElement>('tr[data-highlighted="true"]');
    row?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlightOnPage, highlightRowId]);

  const closeMenu = () => {
    setOpenActionId(null);
    setMenuPoint(null);
  };

  /** Opens the actions menu at the pointer (right-click). */
  const openActionsForRow = (item: T, x: number, y: number) => {
    if (!rowActions) return;
    const id = getRowId(item);
    const acts = typeof rowActions === "function" ? rowActions(item) : rowActions || [];
    if (acts.length === 0) return;
    setOpenActionId(id);
    setMenuPoint({ x, y });
  };

  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableSorting,
    manualPagination: true,
  });

  const colgroup = useMemo(() => {
    const tableCols = table.getVisibleLeafColumns();
    return resolveColgroup(columns, tableCols);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, columns, columnVisibility]);

  // Tooltips for cut-off text, redone whenever the rows or the width change.
  useLayoutEffect(() => {
    if (tableRef.current) markCutText(tableRef.current);
  }, [data, colgroup, boxWidth]);

  // While building: say so when a table's columns cannot fit its width, so it
  // gets a hideBelow or a merged column instead of a sideways scroll.
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || !boxWidth) return; // null = not measured, 0 = hidden
    const need = colgroup.reduce(
      (sum, c) => sum + (c.flex ? (c.minWidth ?? FLEX_MIN) : parseInt(c.width ?? "0", 10)),
      0
    );
    if (need > boxWidth + 1)
      console.warn(
        `DataTable: columns need ${need}px but the table is ${boxWidth}px wide (${colgroup.map((c) => c.id).join(", ")})`
      );
  }, [colgroup, boxWidth]);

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
      <div
        ref={boxRef}
        className="border border-[var(--color-surface-border)] bg-[var(--color-surface)] flex flex-col shadow-[var(--shadow-card)]"
      >
        <div className="overflow-x-auto -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8">
          <table ref={tableRef} className="w-full table-fixed text-left">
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
                          {/* On a right-aligned column the arrow goes before the label, so the label's
                              right edge lines up with the numbers below (the hidden arrow still takes room). */}
                          {canSort && (
                            <span
                              className={`text-[var(--color-ink-subtle)] transition-opacity ${align === "right" ? "order-first" : ""} ${showIndicator ? "opacity-100" : "opacity-0 group-hover:opacity-60"}`}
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
                    data-highlighted={isHighlighted(item) || undefined}
                    aria-current={isHighlighted(item) || undefined}
                    className={`transition-colors group hover:bg-[var(--color-surface-hover)]/60 ${isInteractive ? "cursor-pointer" : ""} ${
                      isHighlighted(item)
                        ? "bg-primary-subtle/60 shadow-[inset_3px_0_0_var(--color-primary)]"
                        : openActionId === getRowId(item)
                          ? "bg-[var(--color-surface-hover)]/60"
                          : ""
                    }`}
                    onClick={() => {
                      if (!isInteractive) return;
                      if (onRowClick) onRowClick(item);
                      else toggleSelected(item);
                    }}
                    onContextMenu={(e) => {
                      // Right-click opens the same actions menu at the pointer (rows without actions keep the browser menu).
                      if (!rowActions) return;
                      const acts = typeof rowActions === "function" ? rowActions(item) : rowActions;
                      if (!acts || acts.length === 0) return;
                      e.preventDefault();
                      openActionsForRow(item, e.clientX, e.clientY);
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
