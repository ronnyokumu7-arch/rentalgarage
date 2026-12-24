// src/lib/notifications/helpers.tsx
// What the notification panel needs to know about one notification:
// its kind, colour, icon, main action, related links and when it happened.
import type { Icon } from "@phosphor-icons/react";
import { Bell, CalendarCheck, Car, CreditCard, Handshake, Info, Signature, User, Warning } from "@phosphor-icons/react";
import type { StatusTone } from "@/lib/status";
import type { Notification } from "@/lib/types";

// ============================================================================
// LINKS
// ============================================================================

/**
 * Notification links are saved by the API, so old rows can outlive a frontend
 * route rename. Keep navigation safe and point old links at the page that now
 * handles them.
 */
export const getNotificationActionUrl = (actionUrl?: string | null): string | null => {
  if (!actionUrl || !actionUrl.startsWith("/")) return null;

  if (/^\/dashboard\/financials\/payments\/\d+/.test(actionUrl)) {
    return "/dashboard/financials?tab=payments";
  }
  if (actionUrl === "/dashboard/financials/commission" || actionUrl === "/dashboard/commission") {
    return "/commission/pay";
  }
  if (actionUrl.startsWith("/super-admin/commission/payments")) {
    return "/super-admin";
  }

  return actionUrl;
};

/** The words on the main button. The server names the next step ("Confirm payment received"). */
export function actionLabelFor(n: Notification): string {
  const fromServer = typeof n.payload?.action_label === "string" ? n.payload.action_label.trim() : "";
  if (fromServer) return fromServer.charAt(0).toUpperCase() + fromServer.slice(1);

  const url = n.action_url ?? "";
  if (url.includes("/bookings/")) return "View booking";
  if (url.includes("/clients/")) return "View client";
  if (url.includes("/fleet/")) return "View car";
  if (url.includes("/partners/")) return "Open partner";
  if (url.includes("tab=contracts")) return "View contract";
  if (url.includes("tab=payments")) return "View payment";
  if (url.includes("commission")) return "View commission";
  return "Open";
}

export interface RelatedLink {
  key: string;
  label: string;
  href: string;
  icon: Icon;
}

/** Other records the notification is about, as quick links (the main action's page left out). */
export function relatedLinksFor(n: Notification): RelatedLink[] {
  const p = n.payload ?? {};
  const main = getNotificationActionUrl(n.action_url);
  const links: RelatedLink[] = [];
  const add = (key: string, label: string, href: string, icon: Icon) => {
    if (href !== main) links.push({ key, label, href, icon });
  };

  if (p.booking_id) add("booking", "Booking", `/dashboard/bookings/${p.booking_id}`, CalendarCheck);
  if (p.client_id) add("client", "Client", `/dashboard/clients/${p.client_id}`, User);
  if (p.vehicle_id) add("vehicle", "Car", `/dashboard/fleet/${p.vehicle_id}`, Car);
  if (p.partner_id) add("partner", "Partner", `/dashboard/partners/${p.partner_id}`, Handshake);
  return links;
}

// ============================================================================
// KIND, COLOUR, ICON
// ============================================================================

const KIND: Record<string, { label: string; icon: Icon }> = {
  booking: { label: "Booking", icon: CalendarCheck },
  payment: { label: "Payment", icon: CreditCard },
  contract: { label: "Contract", icon: Signature },
  vehicle: { label: "Fleet", icon: Car },
  client: { label: "Client", icon: User },
  system: { label: "Account", icon: Info },
  alert: { label: "Alert", icon: Warning },
};

export function notificationKind(n: Pick<Notification, "type">): { label: string; icon: Icon } {
  return KIND[n.type] ?? { label: "Update", icon: Bell };
}

/** Words in a server-made action that mean "someone has to do something". */
const NEEDS_YOU = /confirm|verify|review|update mileage/i;

/** Colour for the icon tile: red for cancellations, amber when it waits on you, else by kind. */
export function notificationTone(n: Notification): StatusTone {
  if (n.type === "alert") return "warning";
  if (/cancel/i.test(n.title)) return "danger";
  if (NEEDS_YOU.test(String(n.payload?.action_label ?? ""))) return "warning";
  if (n.type === "payment") return "success";
  if (n.type === "contract") return "info";
  if (n.type === "system" || n.priority === "low") return "neutral";
  return "brand";
}

// ============================================================================
// TIME
// ============================================================================

/** Compact relative time for list rows: "Just now", "5m", "3h", "2d", then the date. */
export const getTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

/** Full date and time for the details view: "Wed 24 Dec 2026, 14:05". */
export const fullDateTime = (dateString: string): string =>
  new Date(dateString).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Heading a notification sits under in the list. */
export function dayGroup(dateString: string): "Today" | "Yesterday" | "This week" | "Earlier" {
  const date = new Date(dateString);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const dayMs = 24 * 60 * 60 * 1000;
  if (date >= startOfToday) return "Today";
  if (date.getTime() >= startOfToday.getTime() - dayMs) return "Yesterday";
  if (date.getTime() >= startOfToday.getTime() - 6 * dayMs) return "This week";
  return "Earlier";
}

/** Notifications split into day groups, newest first, keeping the server's order inside each. */
export function groupByDay(items: Notification[]): { heading: string; items: Notification[] }[] {
  const groups: { heading: string; items: Notification[] }[] = [];
  for (const n of items) {
    const heading = dayGroup(n.created_at);
    const last = groups[groups.length - 1];
    if (last?.heading === heading) last.items.push(n);
    else groups.push({ heading, items: [n] });
  }
  return groups;
}
