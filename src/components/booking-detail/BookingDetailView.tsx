// src/components/booking-detail/BookingDetailView.tsx
// The agency's page for one booking: where it stands, the next step, and every
// action in one place. Pieces live in this folder; logic in hooks/booking-detail.
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ListChecks } from "@phosphor-icons/react";
import { useBookingButtons } from "@/components/booking-detail/BookingActionsBar";
import BookingContractCard from "@/components/booking-detail/BookingContractCard";
import BookingDialogs from "@/components/booking-detail/BookingDialogs";
import BookingHero from "@/components/booking-detail/BookingHero";
import BookingHistoryCard from "@/components/booking-detail/BookingHistoryCard";
import BookingKeyNumbers from "@/components/booking-detail/BookingKeyNumbers";
import BookingMoneyCard from "@/components/booking-detail/BookingMoneyCard";
import BookingContactButton from "@/components/booking-detail/BookingContactButton";
import { BookingCarCard, BookingDriverCard, showsDriverCard } from "@/components/booking-detail/BookingPeopleCards";
import BookingStageBar from "@/components/booking-detail/BookingStageBar";
import BookingTripCard from "@/components/booking-detail/BookingTripCard";
import ChecklistCard from "@/components/my-profile/ChecklistCard";
import { useBookingActions, type BookingDialog } from "@/hooks/booking-detail/useBookingActions";
import { useBookingDetail } from "@/hooks/booking-detail/useBookingDetail";
import { bookingMoney } from "@/lib/booking-detail/money";
import { nextStep } from "@/lib/booking-detail/nextStep";
import { handoverReadiness, showsHandoverChecklist } from "@/lib/booking-detail/readiness";
import { bookingStages } from "@/lib/booking-detail/stage";

export default function BookingDetailView({ bookingId }: { bookingId: number }) {
  // Live updates pause while a window is open, so nothing changes under the person typing.
  const dialogState = useState<BookingDialog | null>(null);
  const { booking, setBooking, overview, overviewFailed, missing, cover, reload } = useBookingDetail(
    bookingId,
    Boolean(dialogState[0])
  );
  const money = booking ? bookingMoney(booking, overview) : null;
  const actions = useBookingActions(booking, overview, money, reload, dialogState);
  const readiness = booking && money ? handoverReadiness(booking, overview, money) : null;
  const step = booking && money ? nextStep(booking, overview, money, actions.canRefund) : null;
  const buttons = useBookingButtons(
    booking && money && readiness
      ? { booking, overview, money, step, onlyHandoverMissing: readiness.onlyHandoverMissing, actions }
      : null
  );

  if (missing) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-lg font-semibold text-ink-primary">We couldn&apos;t find this booking</p>
        <p className="mt-1 text-sm text-ink-muted">It may belong to another agency, or the link is wrong.</p>
        <Link
          href="/dashboard/bookings"
          className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
        >
          Back to bookings
        </Link>
      </div>
    );
  }
  if (!booking || !money || !readiness) {
    return (
      <div
        className="h-72 animate-pulse rounded-ui border border-surface-border bg-surface"
        aria-label="Loading booking"
      />
    );
  }

  const stages = bookingStages(booking, overview, money);

  return (
    <div className="space-y-6 pb-10">
      <Link
        href="/dashboard/bookings"
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-primary"
      >
        <ArrowLeft size={16} weight="bold" aria-hidden="true" />
        Bookings
      </Link>

      <BookingHero booking={booking} cover={cover} stepButton={buttons.stepButton} menu={buttons.menu} />
      <BookingStageBar stages={stages} why={step?.why ?? null} cancelled={booking.status === "cancelled"} />
      <BookingKeyNumbers booking={booking} money={money} failed={overviewFailed} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <BookingTripCard booking={booking} />
          <BookingContractCard booking={booking} overview={overview} failed={overviewFailed} actions={actions} />
          <BookingMoneyCard
            booking={booking}
            overview={overview}
            money={money}
            failed={overviewFailed}
            actions={actions}
          />
          <BookingHistoryCard overview={overview} failed={overviewFailed} />
        </div>
        <div className="min-w-0 space-y-6">
          {showsHandoverChecklist(booking) && overview && (
            <ChecklistCard
              id="booking-ready"
              icon={ListChecks}
              title="Ready for handover"
              description={`${readiness.score} of ${readiness.total} done. The trip starts once these are ticked.`}
              items={readiness.items}
            />
          )}
          <BookingCarCard booking={booking} />
          {showsDriverCard(booking) && <BookingDriverCard booking={booking} />}
        </div>
      </div>

      <BookingContactButton booking={booking} />
      <BookingDialogs
        booking={booking}
        overview={overview}
        money={money}
        actions={actions}
        onSaved={setBooking}
        reload={reload}
      />
    </div>
  );
}
