// src/components/calendar/BookingChip.tsx
"use client";

import { Car } from "@phosphor-icons/react/ssr";
import type { Booking, Vehicle } from "@/lib/types";
import { AVATAR_TONE, BOOKING_STATUS, statusOf } from "@/lib/status";

interface BookingChipProps {
  booking: Booking;
  vehicle?: Vehicle;
  onClick: () => void;
}

export default function BookingChip({ booking, vehicle, onClick }: BookingChipProps) {
  // Colour from the shared booking status, the same as its status pill.
  const status = statusOf(BOOKING_STATUS, booking.status);
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-2 py-1 rounded-ui border text-2xs font-medium truncate flex items-center gap-1.5 transition-all hover:scale-[1.02] hover:shadow-sm ${AVATAR_TONE[status.tone]}`}
      title={status.label}
    >
      <Car size={10} className="flex-shrink-0 opacity-70" aria-hidden="true" />
      <span className="truncate font-bold">{vehicle?.plate_number || "N/A"}</span>
    </button>
  );
}
