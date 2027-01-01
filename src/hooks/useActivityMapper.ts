// src/hooks/useActivityMapper.ts
"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import type { ActivityData } from "@/components/dashboard/UnifiedActivityCard";
import { format } from "date-fns";
import { PAYMENT_METHOD_LABEL } from "@/lib/booking-detail/money";

/** Booking events in the Dashboard feed. A click opens the Bookings list with it highlighted. */
const BOOKING_FEED_TYPES = [
  "create_booking",
  "update_booking_status",
  "extend_booking",
  "booking_extend",
  "booking_reduce",
  "booking_reschedule",
  "booking_ended_early",
];

/** Card title per new booking status (the stored label reads "Booking Active"). */
const STATUS_TITLE: Record<string, string> = {
  confirmed: "Booking Confirmed",
  active: "Trip Started",
  completed: "Trip Completed",
  cancelled: "Booking Cancelled",
  no_show: "No Show",
  awaiting_mileage: "Awaiting Mileage",
};

const shortDate = (iso?: string) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : format(d, "d MMM");
};

export function useActivityMapper() {
  const router = useRouter();

  // ✅ CRITICAL: memoized so consumers can safely use it in dependency arrays.
  // Without this, every render creates a new function identity → infinite
  // refetch loops in hooks that depend on it (useFinancialOverview).
  const mapActivity = useCallback((activity: any): ActivityData => {
    const type = activity.type || activity.action || "default";
    const label = activity.label || activity.action?.replace(/_/g, " ") || activity.title || "Activity";
    const summary = activity.summary || {};
    const timestamp = activity.timestamp || activity.created_at;
    const client_name = summary.client_name || activity.client?.full_name || activity.client_name;
    const client_phone = summary.client_phone || activity.client?.phone || activity.client_phone;
    const amount = summary.amount || activity.amount;
    const reference = summary.reference || summary.booking_number || activity.reference || activity.transaction_ref;

    // 1. Payments and contracts (the Financials feed). The backend fills in the
    //    client, booking and contract number; the card shows a headline (amount
    //    or contract number) and a detail line. Clicking opens the Payments or
    //    Contracts list with that record highlighted.
    if (["payment_received", "contract_sent", "contract_signed"].includes(type)) {
      const booking = summary.booking_number ? `Booking ${summary.booking_number}` : null;
      let headline: string | undefined;
      let detail: string;
      let link: string;
      if (type === "payment_received") {
        headline = amount ? String(amount) : undefined;
        const method = summary.method ? (PAYMENT_METHOD_LABEL[summary.method] ?? null) : null;
        const ref = summary.reference ? `Ref ${summary.reference}` : null;
        detail = [method, ref].filter(Boolean).join(" · ") || booking || summary.invoice_number || "";
        // Opens the Payments list with this payment highlighted.
        link = activity.target_id
          ? `/dashboard/financials?tab=payments&payment=${activity.target_id}`
          : "/dashboard/financials?tab=payments";
      } else {
        headline = summary.contract_number ? `Contract ${summary.contract_number}` : undefined;
        // Names who signed when the backend knows the client.
        const state =
          type === "contract_signed"
            ? client_name
              ? `Signed by ${client_name}`
              : "Signed by the client"
            : "Waiting for signature";
        detail = [booking, state].filter(Boolean).join(" · ");
        // Opens the Contracts list with this contract highlighted.
        link = activity.target_id
          ? `/dashboard/financials?tab=contracts&contract=${activity.target_id}`
          : "/dashboard/financials?tab=contracts";
      }

      return {
        id: activity.id,
        type,
        title: label,
        headline,
        detail,
        description: activity.description || summary.reason || "",
        amount,
        reference: summary.reference,
        timestamp,
        link,
        client_name,
        client_phone,
        meta: activity.meta,
        priority: activity.priority,
      };
    }

    // 2. Booking events (the Dashboard feed). Headline = booking number, detail =
    //    the car or what changed. Clicking opens the Bookings list with it highlighted.
    if (BOOKING_FEED_TYPES.includes(type)) {
      const car = [summary.vehicle, summary.plate_number].filter(Boolean).join(" · ");
      let title = label;
      // Status changes take their colour and icon from the new status.
      let cardType = type;
      let detail = car;
      if (type === "update_booking_status" && summary.new_status) {
        title = STATUS_TITLE[summary.new_status] ?? label;
        cardType = `booking_${summary.new_status}`;
      } else if (type === "create_booking") {
        const start = shortDate(summary.start_date);
        const end = shortDate(summary.end_date);
        detail = [car, start && end ? `${start} – ${end}` : null].filter(Boolean).join(" · ");
      } else if (type === "extend_booking") {
        const days = summary.extra_days ? `+${summary.extra_days} days` : null;
        detail = [days, summary.additional_cost].filter(Boolean).join(" · ") || car;
      } else if (type === "booking_ended_early") {
        detail = summary.reason || car;
      } else {
        // Date changes store a sentence ("Extended by 2 days. Price up …"): the first part fits.
        detail = (summary.headline ? String(summary.headline).split(". ")[0].replace(/\.$/, "") : "") || car;
      }
      const bookingId = activity.target_id || summary.booking_id;

      return {
        id: activity.id,
        type: cardType,
        title,
        headline: summary.booking_number ? `Booking ${summary.booking_number}` : undefined,
        detail,
        description: activity.description || "",
        amount: null,
        reference: summary.booking_number,
        timestamp,
        link: bookingId ? `/dashboard/bookings?booking=${bookingId}` : "/dashboard/bookings",
        client_name,
        client_phone,
        meta: activity.meta,
        priority: activity.priority,
      };
    }

    // ✅ 3. CLIENT DEEP-LINKS
    if (type === "client_added" || type === "create_client") {
      return {
        id: activity.id,
        type,
        title: label,
        description: activity.description || summary.email || "",
        amount: null,
        reference: undefined,
        timestamp,
        link: `/dashboard/clients/${activity.client_id || activity.target_id || activity.id}`,
        client_name,
        client_phone,
        meta: "New Client",
        priority: activity.priority,
      };
    }

    // ✅ 4. OTHER BOOKING EVENTS: open the booking itself
    if (
      [
        "booking_created",
        "booking_confirmed",
        "update_booking",
        "archive_booking",
        "restore_booking",
        "trip_ending_today",
        "trip_overdue",
        "pickup_not_started",
        "trip_start_undone",
      ].includes(type)
    ) {
      return {
        id: activity.id,
        type,
        title: label,
        description: activity.description || "",
        amount,
        reference: reference || summary.booking_number,
        timestamp,
        link: `/dashboard/bookings/${activity.booking_id || activity.target_id || activity.id}`,
        client_name,
        client_phone,
        meta: summary.booking_days
          ? `${summary.booking_days} Days`
          : summary.extra_days
            ? `+${summary.extra_days} Days`
            : activity.meta,
        priority: activity.priority,
      };
    }

    // ✅ 5. VEHICLE/FLEET DEEP-LINKS
    if (
      [
        "vehicle_rented",
        "vehicle_returned",
        "vehicle_added",
        "create_vehicle",
        "mileage_due",
        "vehicle_insurance_expiring",
      ].includes(type)
    ) {
      const vehicle_id = activity.vehicle_id || activity.target_id || activity.id;
      const plate = summary.plate_number || activity.plate_number;

      return {
        id: activity.id,
        type,
        title: label,
        description: activity.description || (summary.vehicle_name ? `Vehicle: ${summary.vehicle_name}` : ""),
        amount: null,
        reference: plate,
        timestamp,
        link: `/dashboard/fleet/${vehicle_id}`,
        client_name,
        client_phone,
        meta: summary.mileage
          ? `${summary.mileage} KM`
          : summary.days_left
            ? `${summary.days_left} days left`
            : activity.meta,
        priority: activity.priority,
      };
    }

    // ✅ 6. DRIVER/COMPLIANCE DEEP-LINKS (DL Expiring)
    if (type === "dl_expired") {
      return {
        id: activity.id,
        type,
        title: label,
        description: activity.description || (summary.days_left ? `Expires in ${summary.days_left} days` : ""),
        amount: null,
        reference: summary.driver_name || undefined,
        timestamp,
        link: `/dashboard/drivers/${activity.driver_id || activity.target_id || activity.id}`,
        client_name: summary.driver_name,
        client_phone: undefined,
        meta: "Compliance Alert",
        priority: activity.priority,
      };
    }

    // ✅ 7. DEFAULT FALLBACK
    return {
      id: activity.id,
      type,
      title: label,
      description: activity.description || "",
      amount,
      reference,
      timestamp,
      link: activity.link || "/dashboard/activity",
      client_name,
      client_phone,
      meta: activity.meta,
      priority: activity.priority,
    };
  }, []); // ✅ stable identity — no dependencies used inside

  return { mapActivity, router };
}
