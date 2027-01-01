// src/lib/attention/rules.ts
// What "Needs Attention" counts, in one place. The Dashboard widget lists these,
// and the Bookings, Clients and Fleet pages filter by the same rules when opened
// from its "View all" links (?status=late, licence, service_due, insurance…), so
// the widget and the filtered list always agree.
import { isUnconfirmed, pickupMissed } from "@/lib/bookings/onTime";
import type { ClientOwing } from "@/lib/api/clients";
import type { Quotation } from "@/lib/api/invoices";
import type { Booking, Client, Vehicle } from "@/lib/types";

/** The categories, most urgent first (the widget opens on the first with items). */
export type AttentionKind =
  "late" | "pickups" | "reports" | "quotes" | "unconfirmed" | "insurance" | "licences" | "owed" | "refunds" | "service";

/** Status-filter values the list pages accept for these categories. */
export const ATTENTION_FILTER = {
  late: "late",
  pickups: "not_started",
  reports: "pending",
  unconfirmed: "unconfirmed",
  owed: "owes_money",
  refunds: "refund_owed",
  licences: "licence_problem",
  service: "service_due",
  insurance: "insurance_problem",
} as const;

/** "Soon" for licences and insurance. */
export const EXPIRY_SOON_DAYS = 7;
const MS_PER_DAY = 86_400_000;

/** Bookings that still need a valid licence. */
const LIVE_BOOKING = new Set(["pending", "confirmed", "active"]);

const parseDate = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Whole days from today to the date: 0 = today, negative = past. */
const daysFromToday = (date: Date) => {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return Math.round((day.getTime() - startOfToday().getTime()) / MS_PER_DAY);
};

/* ── Late returns ───────────────────────────────────────────────────── */

export interface LateReturn {
  id: number;
  booking_number: string | null;
  client_name: string | null;
  client_phone: string | null;
  vehicle_name: string | null;
  vehicle_plate: string | null;
  due_at: string;
  late_minutes: number;
}

/** Trips still out after the car was due back, latest first. */
export function lateReturns(bookings: Booking[], now = Date.now()): LateReturn[] {
  return bookings
    .flatMap((b) => {
      if (b.status !== "active" || b.is_archived) return [];
      const due = parseDate(b.scheduled_return_at ?? b.end_date);
      if (!due || due.getTime() >= now) return [];
      return [
        {
          id: b.id,
          booking_number: b.booking_number ?? null,
          client_name: b.client_name ?? b.client?.full_name ?? null,
          client_phone: b.client_phone ?? b.client?.phone ?? null,
          vehicle_name: b.vehicle_name ?? (b.vehicle ? `${b.vehicle.make} ${b.vehicle.model}` : null),
          vehicle_plate: b.vehicle_plate ?? b.vehicle?.plate_number ?? null,
          due_at: due.toISOString(),
          late_minutes: Math.floor((now - due.getTime()) / 60_000),
        },
      ];
    })
    .sort((a, b) => b.late_minutes - a.late_minutes);
}

/* ── Pickups nobody started ─────────────────────────────────────────── */

export interface MissedPickup {
  id: number;
  booking_number: string | null;
  client_name: string | null;
  client_phone: string | null;
  vehicle_name: string | null;
  vehicle_plate: string | null;
  pickup_at: string;
  late_minutes: number;
}

/** Bookings whose pickup time passed without the trip starting, newest first. */
export function missedPickups(bookings: Booking[], now = Date.now()): MissedPickup[] {
  return bookings
    .filter((b) => pickupMissed(b, now))
    .map((b) => {
      const at = new Date(b.pickup_at ?? b.start_date);
      return {
        id: b.id,
        booking_number: b.booking_number ?? null,
        client_name: b.client_name ?? b.client?.full_name ?? null,
        client_phone: b.client_phone ?? b.client?.phone ?? null,
        vehicle_name: b.vehicle_name ?? (b.vehicle ? `${b.vehicle.make} ${b.vehicle.model}` : null),
        vehicle_plate: b.vehicle_plate ?? b.vehicle?.plate_number ?? null,
        pickup_at: at.toISOString(),
        late_minutes: Math.floor((now - at.getTime()) / 60_000),
      };
    })
    .sort((a, b) => a.late_minutes - b.late_minutes);
}

/** Bookings still unconfirmed after their pickup passed (the car is free for others),
 *  newest first. They cancel themselves after their end date. */
export function unconfirmedBookings(bookings: Booking[], now = Date.now()): MissedPickup[] {
  return bookings
    .filter((b) => isUnconfirmed(b, now))
    .map((b) => {
      const at = new Date(b.pickup_at ?? b.start_date);
      return {
        id: b.id,
        booking_number: b.booking_number ?? null,
        client_name: b.client_name ?? b.client?.full_name ?? null,
        client_phone: b.client_phone ?? b.client?.phone ?? null,
        vehicle_name: b.vehicle_name ?? (b.vehicle ? `${b.vehicle.make} ${b.vehicle.model}` : null),
        vehicle_plate: b.vehicle_plate ?? b.vehicle?.plate_number ?? null,
        pickup_at: at.toISOString(),
        late_minutes: Math.floor((now - at.getTime()) / 60_000),
      };
    })
    .sort((a, b) => a.late_minutes - b.late_minutes);
}

/* ── Accepted quotes ────────────────────────────────────────────────── */

/** Quotes a client accepted that nobody has booked yet (a quote never books
 *  itself: staff call the client and create the booking). Soonest pickup first. */
export function acceptedQuotes(quotes: Quotation[]): Quotation[] {
  return quotes
    .filter((q) => q.status === "accepted" && !q.booking_id)
    .sort((a, b) => new Date(a.pickup_at).getTime() - new Date(b.pickup_at).getTime());
}

/* ── Money owed by clients ──────────────────────────────────────────── */

export interface ClientOwed {
  client_id: number;
  client_name: string | null;
  client_phone: string | null;
  owed: number;
  overdue: number;
}

/** Clients with money past its due date, most first. The Clients page's
 *  "Owes money" filter lists everyone who owes, due or not. */
export function clientsOverdue(owing: ClientOwing[], clients: Client[]): ClientOwed[] {
  const byId = new Map(clients.map((c) => [c.id, c]));
  return owing
    .filter((o) => o.overdue > 0)
    .map((o) => {
      const c = byId.get(o.client_id);
      return {
        client_id: o.client_id,
        client_name: c?.full_name ?? null,
        client_phone: c?.phone ?? null,
        owed: o.owed,
        overdue: o.overdue,
      };
    })
    .sort((a, b) => b.overdue - a.overdue);
}

/* ── Service ────────────────────────────────────────────────────────── */

export interface ServiceDue {
  id: number;
  plate_number: string;
  vehicle_name: string;
  /** Return mileage not logged yet (after a trip). */
  mileage_missing: boolean;
  /** Km past the service point; null when only the mileage is missing. */
  km_over: number | null;
}

/** Cars past their service mileage, or waiting for the return mileage. */
export function serviceDue(vehicles: Vehicle[]): ServiceDue[] {
  return vehicles
    .flatMap((v) => {
      if (v.is_archived) return [];
      const over =
        v.next_service_km !== null && v.next_service_km !== undefined && v.current_mileage >= v.next_service_km
          ? v.current_mileage - v.next_service_km
          : null;
      if (over === null && !v.mileage_due) return [];
      return [
        {
          id: v.id,
          plate_number: v.plate_number,
          vehicle_name: `${v.make} ${v.model}`,
          mileage_missing: Boolean(v.mileage_due),
          km_over: over,
        },
      ];
    })
    .sort((a, b) => (b.km_over ?? -1) - (a.km_over ?? -1));
}

/* ── Insurance ──────────────────────────────────────────────────────── */

export interface InsuranceAlert {
  id: number;
  plate_number: string;
  vehicle_name: string;
  expires_on: string;
  /** 0 = today, negative = days since it ran out. */
  days_left: number;
}

/** Cars in the fleet whose insurance has run out or runs out within a week. */
export function insuranceAlerts(vehicles: Vehicle[]): InsuranceAlert[] {
  return vehicles
    .flatMap((v) => {
      if (v.is_archived || v.status === "retired") return [];
      const expiry = parseDate(v.insurance_expiry);
      if (!expiry) return [];
      const days = daysFromToday(expiry);
      if (days > EXPIRY_SOON_DAYS) return [];
      return [
        {
          id: v.id,
          plate_number: v.plate_number,
          vehicle_name: `${v.make} ${v.model}`,
          expires_on: expiry.toISOString(),
          days_left: days,
        },
      ];
    })
    .sort((a, b) => a.days_left - b.days_left);
}

/* ── Licences ───────────────────────────────────────────────────────── */

export interface LicenceAlert {
  id: number;
  client_name: string;
  client_phone: string | null;
  /** Whose licence: the client's own (self-drive) or the driver they bring. */
  whose: "client" | "driver";
  expires_on: string;
  /** 0 = today, negative = days since it ran out. */
  days_left: number;
  /** The booking it gets in the way of, if any. */
  booking_id: number | null;
  booking_number: string | null;
  booking_ends: string | null;
}

/**
 * Licences that matter now: a client with an upcoming or active booking whose
 * licence has run out or runs out before the trip ends, plus anyone whose licence
 * runs out within a week. Old clients with no bookings don't count. Self-drive
 * clients need their own licence; clients who bring a driver need the driver's;
 * chauffeur clients need none.
 */
export function licenceAlerts(clients: Client[], bookings: Booking[]): LicenceAlert[] {
  const liveByClient = new Map<number, Booking[]>();
  for (const b of bookings) {
    if (b.is_archived || !LIVE_BOOKING.has(b.status)) continue;
    const list = liveByClient.get(b.client_id) ?? [];
    list.push(b);
    liveByClient.set(b.client_id, list);
  }

  return clients
    .flatMap((c) => {
      if (c.is_archived) return [];
      const raw =
        c.driving_arrangement === "self_drive"
          ? c.dl_expiry
          : c.driving_arrangement === "own_driver"
            ? c.driver?.dl_expiry
            : null;
      const expiry = parseDate(raw);
      if (!expiry) return [];
      const days = daysFromToday(expiry);

      // The first live booking that ends after the licence runs out.
      const blocked = (liveByClient.get(c.id) ?? [])
        .filter((b) => {
          const ends = parseDate(b.end_date);
          return ends !== null && ends.getTime() > expiry.getTime();
        })
        .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())[0];

      const soon = days >= 0 && days <= EXPIRY_SOON_DAYS;
      if (!blocked && !soon) return [];
      return [
        {
          id: c.id,
          client_name: c.full_name,
          client_phone: c.phone ?? null,
          whose: c.driving_arrangement === "self_drive" ? ("client" as const) : ("driver" as const),
          expires_on: expiry.toISOString(),
          days_left: days,
          booking_id: blocked?.id ?? null,
          booking_number: blocked?.booking_number ?? null,
          booking_ends: blocked?.end_date ?? null,
        },
      ];
    })
    .sort((a, b) => Number(b.booking_id !== null) - Number(a.booking_id !== null) || a.days_left - b.days_left);
}
