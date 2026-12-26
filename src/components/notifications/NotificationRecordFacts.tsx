// src/components/notifications/NotificationRecordFacts.tsx
// "At a glance": live facts about the record a notification is about (booking, payment,
// client, car or contract), read fresh so the status is today's, not the day it was sent.
"use client";

import { useEffect, useState, type ReactNode } from "react";
import StatusBadge from "@/components/ui/StatusBadge";
import { bookingsApi } from "@/lib/api/bookings";
import { clientsApi } from "@/lib/api/clients";
import { contractsApi } from "@/lib/api/contracts";
import { paymentsApi } from "@/lib/api/payments";
import { vehiclesApi } from "@/lib/api/vehicles";
import { formatMoney } from "@/lib/fleet/constants";
import { clientStatusInfo } from "@/lib/clients/shownStatus";
import { BOOKING_STATUS, CONTRACT_STATUS, PAYMENT_STATUS, statusOf, vehicleStatus } from "@/lib/status";
import type { Booking, Client, Contract, Notification, Payment, Vehicle } from "@/lib/types";
import { displayPhone } from "@/lib/phone";

type Fact = { label: string; value: ReactNode };

type RecordKind = "booking" | "payment" | "client" | "vehicle" | "contract";

/**
 * Which record to read. Commission payments and partner contracts carry ids from
 * other tables, so they are never looked up as client payments or client contracts.
 */
function recordFor(n: Notification): { kind: RecordKind; id: number } | null {
  const p = n.payload ?? {};
  const url = n.action_url ?? "";
  const isCommission = url.includes("commission") || url.startsWith("/super-admin");
  const isPartner = Boolean(p.partner_id);

  if (p.payment_id && n.type === "payment" && !isCommission) return { kind: "payment", id: p.payment_id };
  if (p.booking_id) return { kind: "booking", id: p.booking_id };
  if (p.contract_id && !isPartner) return { kind: "contract", id: p.contract_id };
  if (p.client_id) return { kind: "client", id: p.client_id };
  if (p.vehicle_id) return { kind: "vehicle", id: p.vehicle_id };
  return null;
}

async function load(kind: RecordKind, id: number): Promise<Fact[]> {
  const quiet = { skipToast: true };
  switch (kind) {
    case "booking": {
      const b: Booking = await bookingsApi.get(id, quiet);
      return [
        { label: "Status", value: <StatusBadge size="sm" {...statusOf(BOOKING_STATUS, b.status)} /> },
        { label: "Booking", value: b.booking_number || `#${b.id}` },
        b.client_name && { label: "Client", value: b.client_name },
        b.vehicle_name && {
          label: "Car",
          value: `${b.vehicle_name}${b.vehicle_plate ? ` · ${b.vehicle_plate}` : ""}`,
        },
        { label: "Trip", value: `${shortDate(b.start_date)} → ${shortDate(b.end_date)}` },
        { label: "Total", value: formatMoney(b.total_amount, b.currency_code || "KES") },
      ].filter(Boolean) as Fact[];
    }
    case "payment": {
      const pay: Payment = await paymentsApi.get(id, quiet);
      return [
        { label: "Status", value: <StatusBadge size="sm" {...statusOf(PAYMENT_STATUS, pay.status)} /> },
        { label: "Amount", value: formatMoney(pay.amount, pay.currency_code || "KES") },
        pay.method && { label: "Method", value: words(String(pay.method)) },
        pay.reference && { label: "Reference", value: pay.reference },
        pay.invoice_number && { label: "Invoice", value: pay.invoice_number },
        pay.client_name && { label: "Client", value: pay.client_name },
      ].filter(Boolean) as Fact[];
    }
    case "client": {
      const c: Client = await clientsApi.get(id, quiet);
      return [
        { label: "Status", value: <StatusBadge size="sm" {...clientStatusInfo(c)} /> },
        { label: "Name", value: c.full_name },
        c.phone && { label: "Phone", value: displayPhone(c.phone) },
        c.email && { label: "Email", value: c.email },
      ].filter(Boolean) as Fact[];
    }
    case "vehicle": {
      const v: Vehicle = await vehiclesApi.get(id, quiet);
      return [
        { label: "Status", value: <StatusBadge size="sm" {...vehicleStatus(v.status)} /> },
        { label: "Car", value: `${v.make} ${v.model}${v.year ? ` (${v.year})` : ""}` },
        { label: "Plate", value: v.plate_number },
      ];
    }
    case "contract": {
      const k: Contract = await contractsApi.get(id, quiet);
      return [
        { label: "Status", value: <StatusBadge size="sm" {...statusOf(CONTRACT_STATUS, k.status)} /> },
        { label: "Contract", value: k.contract_number },
        k.client_name && { label: "Client", value: k.client_name },
        k.booking_number && { label: "Booking", value: k.booking_number },
      ].filter(Boolean) as Fact[];
    }
  }
}

/** Facts the notification carried itself, for records that aren't read live (e.g. commission). */
function payloadFacts(n: Notification): Fact[] {
  const p = n.payload ?? {};
  return [
    p.amount !== undefined && p.amount !== null && p.amount !== "" && { label: "Amount", value: String(p.amount) },
    p.reference && { label: "Reference", value: String(p.reference) },
    p.invoice_number && { label: "Invoice", value: String(p.invoice_number) },
    p.booking_number && { label: "Booking", value: String(p.booking_number) },
    p.contract_number && { label: "Contract", value: String(p.contract_number) },
  ].filter(Boolean) as Fact[];
}

const shortDate = (d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const words = (s: string) => {
  const t = s.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export default function NotificationRecordFacts({ notification }: { notification: Notification }) {
  const record = recordFor(notification);
  const [facts, setFacts] = useState<Fact[] | null>(null);
  const [loading, setLoading] = useState(Boolean(record));

  const kind = record?.kind;
  const id = record?.id;

  useEffect(() => {
    let alive = true;
    setFacts(null);
    if (!kind || !id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    load(kind, id)
      .then((f) => alive && setFacts(f))
      .catch(() => alive && setFacts(null)) // removed or out of reach: fall back to what the notification says
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [kind, id]);

  const shown = facts ?? (loading ? null : payloadFacts(notification));

  if (loading) {
    return (
      <div className="animate-pulse space-y-3 rounded-ui border border-surface-border bg-surface-sunken p-4">
        <span className="block h-2.5 w-1/4 rounded-full bg-surface-border" />
        <span className="block h-3 w-2/3 rounded-full bg-surface-border" />
        <span className="block h-3 w-1/2 rounded-full bg-surface-border" />
      </div>
    );
  }
  if (!shown || shown.length === 0) return null;

  return (
    <section
      className="rounded-ui border border-surface-border bg-surface-sunken p-4"
      aria-label="At a glance"
      data-notification-facts
    >
      <p className="mb-3 text-2xs font-bold uppercase tracking-wider text-ink-muted">At a glance</p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {shown.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-2xs font-medium text-ink-muted">{f.label}</dt>
            <dd className="mt-0.5 truncate text-sm font-semibold text-ink-primary">{f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
