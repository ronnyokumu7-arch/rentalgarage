// src/components/booking-detail/BookingDialogs.tsx
// Every window the booking page opens: edit, change dates, cancel, start the trip,
// return and check the car in, deposit and charges, money, and send the contract.
"use client";

import { EnvelopeSimple, Link as LinkIcon } from "@phosphor-icons/react";
import EditBookingModal from "@/components/bookings/EditBookingModal";
import BookingCancelDialog from "@/components/booking-detail/BookingCancelDialog";
import BookingCheckInDialog from "@/components/booking-detail/BookingCheckInDialog";
import BookingCloseoutDialogs from "@/components/booking-detail/BookingCloseoutDialogs";
import BookingDatesDialog from "@/components/booking-detail/BookingDatesDialog";
import BookingPaymentDialogs from "@/components/booking-detail/BookingPaymentDialogs";
import BookingRefundDialogs from "@/components/booking-detail/BookingRefundDialogs";
import BookingStartDialog from "@/components/booking-detail/BookingStartDialog";
import Modal from "@/components/ui/Modal";
import type { BookingActions } from "@/hooks/booking-detail/useBookingActions";
import type { BookingOverview } from "@/lib/api/bookingDetail";
import { clientName } from "@/lib/booking-detail/format";
import type { BookingMoney } from "@/lib/booking-detail/money";
import type { Booking } from "@/lib/types";

function SendContractDialog({
  booking,
  overview,
  actions,
}: {
  booking: Booking;
  overview: BookingOverview | null;
  actions: BookingActions;
}) {
  const email = booking.client?.email;
  const option =
    "flex w-full items-start gap-3 rounded-ui border border-surface-border bg-surface p-4 text-left transition-colors hover:border-primary hover:bg-surface-hover disabled:opacity-60";
  return (
    <Modal
      open={actions.dialog === "send_contract"}
      onClose={actions.close}
      title="Send the contract"
      subtitle={`${overview?.contract?.contract_number ?? ""} · ${clientName(booking)}`}
      size="sm"
    >
      <div className="space-y-3">
        <button
          type="button"
          className={option}
          disabled={Boolean(actions.busy)}
          onClick={async () => {
            await actions.copyContractLink();
            actions.close();
          }}
        >
          <LinkIcon size={22} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
          <span>
            <span className="block text-sm font-semibold text-ink-primary">Copy the signing link</span>
            <span className="block text-sm text-ink-muted">
              Paste it in WhatsApp or SMS. The client signs on their phone.
            </span>
          </span>
        </button>
        <button
          type="button"
          className={option}
          disabled={!email || Boolean(actions.busy)}
          onClick={async () => {
            await actions.emailContract();
            actions.close();
          }}
        >
          <EnvelopeSimple size={22} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
          <span>
            <span className="block text-sm font-semibold text-ink-primary">Email it to the client</span>
            <span className="block text-sm text-ink-muted">
              {email
                ? `Sends the signing link to ${email}.`
                : "The client has no email address. Add one on their page."}
            </span>
          </span>
        </button>
      </div>
    </Modal>
  );
}

interface Props {
  booking: Booking;
  overview: BookingOverview | null;
  money: BookingMoney;
  actions: BookingActions;
  onSaved: (booking: Booking) => void;
  reload: (silent?: boolean) => Promise<void>;
}

export default function BookingDialogs({ booking, overview, money, actions, onSaved, reload }: Props) {
  return (
    <>
      <EditBookingModal
        booking={booking}
        open={actions.dialog === "edit"}
        focus={actions.editFocus}
        onClose={actions.close}
        onSaved={(b) => {
          onSaved(b);
          void reload(true);
        }}
      />
      <BookingDatesDialog booking={booking} contract={overview?.contract ?? null} actions={actions} />
      <BookingStartDialog
        booking={booking}
        withoutChecklist={Boolean(
          overview?.readiness.blockers.length === 1 && overview.readiness.blockers[0] === "handover"
        )}
        actions={actions}
      />
      <BookingCheckInDialog booking={booking} actions={actions} />
      <BookingCloseoutDialogs booking={booking} money={money} actions={actions} />
      <BookingCancelDialog booking={booking} actions={actions} />
      <SendContractDialog booking={booking} overview={overview} actions={actions} />
      <BookingPaymentDialogs booking={booking} money={money} actions={actions} />
      <BookingRefundDialogs booking={booking} money={money} actions={actions} />
    </>
  );
}
