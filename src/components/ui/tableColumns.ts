// src/components/ui/tableColumns.ts
// Standard column sizes for ui/DataTable, so every table in the app lines up the
// same way. Use these instead of typing widths into a table.
//
// The layout rule:
//   • Column 1 says who or what the row is (avatar or icon, name, grey second
//     line). It has a fixed width: COL.identity.
//   • One column stretches to take the spare room: the one with the longest text
//     (email, vehicle, description, client). When nothing on the left is long,
//     column 1 stretches instead (COL.identityFlex), so a short value like a
//     plate number never sits in a wide empty gap.
//   • Everything else uses a standard size below. Money and counts sit right.
//   • A table must fit a 1280px screen. Columns that matter less get `hideBelow`
//     (the table's own width in px) instead of making the table scroll sideways.
//   • Cut-off text shows in full in a tooltip; DataTable does that by itself.
import type { ColumnMeta } from "@/components/ui/DataTable";

export const COL = {
  /** Column 1: avatar or icon + name + grey second line. */
  identity: { width: 280 },
  /** Column 1 when it is also the column that stretches. */
  identityFlex: { flex: true, minWidth: 260 },
  /** "+254 791 174 587" with its icon. */
  phone: { width: 180 },
  /** "05 Aug 2026". */
  date: { width: 130 },
  /** "23 Nov → 25 Dec 2026". */
  dateRange: { width: 200 },
  /** A status pill. */
  status: { width: 150 },
  /** "KES 150,000". */
  money: { width: 150, align: "right" },
  /** A small number: cars, trips, days. */
  count: { width: 90, align: "right" },
  /** A short code: booking, invoice or payment reference, plate. */
  ref: { width: 150 },
  /** A short label: role, pay type, arrangement. */
  label: { width: 150 },
} satisfies Record<string, ColumnMeta>;

/** The column that takes the spare room. */
export const flexCol = (minWidth = 220): ColumnMeta => ({ flex: true, minWidth });

/** Table widths (px) below which a less important column is hidden. */
export const HIDE_BELOW = {
  /** Shown on wide screens only (about 1440px and up). */
  wide: 1240,
  /** Shown on laptops and up (a 1280px screen gives a table about 1166px wide). */
  laptop: 1160,
} as const;
