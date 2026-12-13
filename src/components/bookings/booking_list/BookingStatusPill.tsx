// src/components/bookings/booking_list/BookingStatusPill.tsx
import {
  CalendarDots as CalendarDays,
  CheckCircle, // ✅ UPDATED: Replaced bare 'Check' with 'CheckCircle'
  Clock,
  SealCheck,
  XCircle,
} from "@phosphor-icons/react/ssr";
import type { BookingStatus } from "@/lib/types";
import StatusPill from "@/components/ui/StatusPill";
import { statusLabels, statusStyles } from "./constants";

const statusIcons = {
  pending: Clock,
  confirmed: CalendarDays,
  active: CheckCircle, // ✅ UPDATED: Now has its own unique circle border
  completed: SealCheck,
  cancelled: XCircle,
} satisfies Record<BookingStatus, typeof CheckCircle>;

export default function BookingStatusPill({ status }: { status: BookingStatus }) {
  const Icon = statusIcons[status] || CheckCircle;
  const style = statusStyles[status] || statusStyles.completed;

  return (
    <StatusPill
      label={statusLabels[status] || status}
      icon={Icon}
      className={`${style.bg} ${style.text}`}
    />
  );
}
