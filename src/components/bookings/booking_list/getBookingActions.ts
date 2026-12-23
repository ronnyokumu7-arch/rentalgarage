/**
 * Shared row-actions factory — consumed by both CardGrid (mobile) and
 * DataTable (desktop) so behaviour is identical across breakpoints.
 *
 * Direct bookings stay pending until the operator confirms them. Manual
 * quotations live in Financials and are separate from booking actions.
 */
import { Link as LinkIcon, Prohibit as Ban, XCircle, FileText, CalendarPlus, Shield } from "@phosphor-icons/react/ssr";
import type { RowAction } from "@/components/ui/DataTable";
import type { Booking } from "@/lib/types";

export interface BookingActionsContext {
  routerPush: (href: string) => void;
  onExtendBooking: (booking: Booking) => void;
  handleConfirm: (id: number) => void;
  handleStartTrip: (id: number) => void;
  handleCompleteTrip: (id: number) => void;
  handleCancel: (id: number) => void; // ✅ now prompts for reason
  handleNoShow: (id: number) => void; // ✅ now calls cancel(reason=no_show)
  handleCopyContractLink: (id: number) => void;
  handleCopyInvoiceLink: (id: number) => void;
}

export const getBookingActions = (booking: Booking, ctx: BookingActionsContext): RowAction<Booking>[] => {
  const {
    routerPush,
    onExtendBooking,
    handleConfirm,
    handleStartTrip,
    handleCompleteTrip,
    handleCancel,
    handleNoShow,
    handleCopyContractLink,
    handleCopyInvoiceLink,
  } = ctx;

  const actions: RowAction<Booking>[] = [
    { label: "Manage Booking", icon: FileText, onClick: () => routerPush(`/dashboard/bookings/${booking.id}`) },

    // Contract links are the client entry point for an existing booking.
    {
      label: "Send Contract",
      icon: LinkIcon,
      onClick: () => handleCopyContractLink(booking.id),
    },
    {
      label: "Send Invoice",
      icon: LinkIcon,
      onClick: () => handleCopyInvoiceLink(booking.id),
    },
  ];

  if (booking.status === "pending") {
    actions.push(
      { label: "Confirm Booking", icon: Shield, variant: "primary", onClick: () => handleConfirm(booking.id) },
      { label: "Cancel Booking", icon: Ban, variant: "danger", onClick: () => handleCancel(booking.id) }
    );
  }

  if (booking.status === "confirmed") {
    actions.push(
      { label: "Start Trip", icon: Shield, variant: "primary", onClick: () => handleStartTrip(booking.id) },
      { label: "Mark No-Show", icon: XCircle, variant: "default", onClick: () => handleNoShow(booking.id) },
      { label: "Cancel Booking", icon: Ban, variant: "danger", onClick: () => handleCancel(booking.id) }
    );
  }

  if (booking.status === "active") {
    actions.push(
      { label: "Complete Trip", icon: Shield, variant: "primary", onClick: () => handleCompleteTrip(booking.id) },
      { label: "Extend Booking", icon: CalendarPlus, variant: "default", onClick: () => onExtendBooking(booking) }
    );
  }

  if (booking.status === "completed") {
    actions.push({
      label: "Extend Booking",
      icon: CalendarPlus,
      variant: "default",
      onClick: () => onExtendBooking(booking),
    });
  }

  return actions;
};
