// src/lib/vehicle-profile/people.ts
// The client's name on a booking, however the API sent it.
import type { Booking } from "@/lib/types";

export function bookingClientName(b: Booking): string {
  const c = b.client;
  const joined = c ? [c.first_name, c.last_name].filter(Boolean).join(" ") : "";
  return b.client_name || c?.full_name || joined || c?.company_name || "Client";
}
