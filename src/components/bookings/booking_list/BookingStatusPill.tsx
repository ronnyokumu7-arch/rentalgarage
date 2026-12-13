import {
  CalendarDots as CalendarDays,
  Check,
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
  active: Check,
  completed: SealCheck,
  cancelled: XCircle,
} satisfies Record<BookingStatus, typeof Check>;

export default function BookingStatusPill({ status }: { status: BookingStatus }) {
  const Icon = statusIcons[status] || Check;
  const style = statusStyles[status] || statusStyles.completed;

  return (
    <StatusPill
      label={statusLabels[status] || status}
      icon={Icon}
      className={`${style.bg} ${style.text}`}
    />
  );
}
