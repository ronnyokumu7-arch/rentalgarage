/** Status styling, labels, and pure helpers for the bookings list modules. */

import type { BookingStatus, CancellationReason } from "@/lib/types";

export const statusStyles: Record<BookingStatus, { bg: string; text: string }> = {
  pending: { bg: "bg-status-pending", text: "text-status-pending" },
  confirmed: { bg: "bg-status-confirmed", text: "text-status-confirmed" },
  active: { bg: "bg-status-active", text: "text-status-active" },
  completed: { bg: "bg-status-completed", text: "text-status-completed" },
  cancelled: { bg: "bg-status-cancelled", text: "text-status-cancelled" },
};

export const statusLabels: Record<BookingStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const statusDotColors: Record<BookingStatus, string> = {
  pending: "bg-status-pending",
  confirmed: "bg-status-confirmed",
  active: "bg-status-active",
  completed: "bg-status-completed",
  cancelled: "bg-status-cancelled",
};

// ✅ LIFECYCLE: cancellation reason labels (displayed alongside the cancelled status chip)
export const cancellationReasonLabels: Record<CancellationReason, string> = {
  client_cancelled: "Client Cancelled",
  agency_cancelled: "Agency Cancelled",
  no_show: "No Show",
  expired_unpaid: "Expired Unpaid",
};

export const formatDateShort = (dateStr: string) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear()).slice(-2)}`;
};
