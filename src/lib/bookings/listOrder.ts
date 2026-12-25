// The order every bookings list uses, phone and desktop: trips on the road first,
// then confirmed, then waiting for review, then finished ones. Within a group the
// latest start date comes first.
import type { Booking } from "@/lib/types";

const GROUP: Record<string, number> = {
  active: 1,
  confirmed: 2,
  pending: 3,
  completed: 4,
  cancelled: 5,
};

export function sortBookingsForList<T extends Pick<Booking, "status" | "start_date" | "id">>(bookings: T[]): T[] {
  return [...bookings].sort((a, b) => {
    const group = (GROUP[a.status] ?? 99) - (GROUP[b.status] ?? 99);
    if (group !== 0) return group;
    const start = (new Date(b.start_date).getTime() || 0) - (new Date(a.start_date).getTime() || 0);
    return start || b.id - a.id;
  });
}
