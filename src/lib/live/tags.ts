// src/lib/live/tags.ts
// Which cached screens to re-read when the server says something changed.
//
// A query is refreshed when any part of its key equals one of the tags for the
// kind that changed. Keys therefore name what they show, e.g.
// ["bookings", id] or ["dashboard-data", userId, tenantId, "bookings"].
import type { Query, QueryClient } from "@tanstack/react-query";
import type { LiveChange } from "./status";

const PARTNER_AREAS = ["agency-partners", "partner-portal", "partners"];

/** Kind sent by the server → key tags it affects (its own name is always included). */
const RELATED: Record<string, string[]> = {
  bookings: ["vehicles", "clients", "drivers", "tasks", "invoices", "contracts", "reports", "search", "calendar"],
  vehicles: ["bookings", "reports", "search", ...PARTNER_AREAS],
  clients: ["bookings", "client-profile", "search", "client-portal"],
  client_invites: ["clients"],
  drivers: ["bookings", "client-portal"],
  invoices: ["bookings", "payments", "reports", "financials", "public-invoice", "client-portal"],
  payments: ["invoices", "bookings", "reports", "financials", "public-invoice", "client-portal"],
  contracts: ["bookings", "public-contract", "client-portal"],
  quotations: ["bookings", "invoices", "public-quotation", "client-portal"],
  tasks: ["bookings"],
  users: ["team", "me"],
  roles: ["team", "users"],
  notifications: [],
  activity: ["bookings", "clients", "vehicles"],
  documents: ["vault", "bookings", "clients", "vehicles"],
  tenants: ["agencies", "tenant", "super-admin"],
  tenant: [
    "settings",
    "payment-gateways",
    "tenants",
    "public-contract",
    "public-invoice",
    "public-quotation",
    "client-portal",
  ],
  subscriptions: ["agencies", "tenants", "billing", "super-admin"],
  commission: ["agencies", "billing", "super-admin"],
  platform: ["platform-settings", "super-admin"],
  partners: PARTNER_AREAS,
  partner_trips: PARTNER_AREAS,
  partner_ledger: PARTNER_AREAS,
  partner_agreements: PARTNER_AREAS,
  partner_vehicles: [...PARTNER_AREAS, "vehicles"],
  partner_time_off: [...PARTNER_AREAS, "vehicles", "bookings"],
  partner_car_offers: PARTNER_AREAS,
  partner_contracts: PARTNER_AREAS,
  partner_notifications: ["partner-portal"],
};

export function tagsFor(kinds: string[]): Set<string> {
  const tags = new Set<string>();
  for (const kind of kinds) {
    tags.add(kind);
    (RELATED[kind] ?? []).forEach((tag) => tags.add(tag));
  }
  return tags;
}

function keyMatches(query: Query, tags: Set<string>): boolean {
  return query.queryKey.some((part) => typeof part === "string" && tags.has(part));
}

/**
 * Marks matching queries stale and quietly re-reads the ones on screen.
 * Data already shown stays shown until the new data arrives.
 */
export function applyLiveChanges(qc: QueryClient, changes: LiveChange[] | null) {
  if (changes === null) {
    void qc.invalidateQueries({ refetchType: "active" });
    return;
  }
  const tags = tagsFor(Array.from(new Set(changes.map((c) => c.k))));
  void qc.invalidateQueries({ predicate: (query) => keyMatches(query, tags), refetchType: "active" });
}
