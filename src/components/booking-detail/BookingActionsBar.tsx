// src/components/booking-detail/BookingActionsBar.tsx
// The booking's main button (always the next step) and its "⋮" menu for everything else.
// Returned as two pieces so the header can place them (the ⋮ sits by the title on a phone).
"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Icon } from "@phosphor-icons/react";
import {
  Archive,
  ArrowCounterClockwise,
  CalendarDots,
  CheckCircle,
  FileText,
  Flag,
  Link as LinkIcon,
  PaperPlaneTilt,
  PencilSimple,
  Play,
  StopCircle,
  User,
  Car,
  XCircle,
  DownloadSimple,
  HandCoins,
  MagnifyingGlass,
  ArrowUUpLeft,
} from "@phosphor-icons/react";
import ProfileMenu, { type ProfileMenuItem } from "@/components/my-profile/ProfileMenu";
import Spinner from "@/components/ui/Spinner";
import type { BookingActions } from "@/hooks/booking-detail/useBookingActions";
import type { BookingOverview } from "@/lib/api/bookingDetail";
import type { BookingMoney } from "@/lib/booking-detail/money";
import type { NextStep, NextStepKey } from "@/lib/booking-detail/nextStep";
import type { Booking } from "@/lib/types";

const STEP_ICON: Record<NextStepKey, Icon> = {
  confirm: CheckCircle,
  make_contract: FileText,
  send_contract: PaperPlaneTilt,
  record_payment: HandCoins,
  check_payment: MagnifyingGlass,
  open_client: User,
  open_car: Car,
  start: Play,
  check_in: Flag,
  pay_back: ArrowUUpLeft,
};

interface Props {
  booking: Booking;
  overview: BookingOverview | null;
  money: BookingMoney;
  step: NextStep | null;
  onlyHandoverMissing: boolean;
  actions: BookingActions;
}

export function useBookingButtons(props: Props | null): { stepButton: ReactNode; menu: ReactNode } {
  const router = useRouter();
  if (!props) return { stepButton: null, menu: null };
  const { booking, overview, money, step, actions } = props;
  const { status, is_archived: archived } = booking;
  const contract = overview?.contract ?? null;
  const notStarted = status === "pending" || status === "confirmed";

  const doStep = (key: NextStepKey) => {
    switch (key) {
      case "confirm":
        return void actions.confirm();
      case "make_contract":
        return void actions.makeContract();
      case "send_contract":
        return actions.open("send_contract");
      case "record_payment":
        return actions.open("record_payment");
      case "check_payment":
        return document.getElementById("booking-money")?.scrollIntoView({ behavior: "smooth" });
      case "open_client":
        return router.push(`/dashboard/clients/${booking.client_id}`);
      case "open_car":
        return router.push(`/dashboard/fleet/${booking.vehicle_id}`);
      case "start":
        return actions.open("start");
      case "check_in":
        return actions.open("check_in");
      case "pay_back":
        return actions.canRefund
          ? actions.open("record_refund")
          : document.getElementById("booking-money")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const items: ProfileMenuItem[] = [];
  if (!archived && status !== "cancelled") {
    items.push({ icon: PencilSimple, label: "Edit booking", onClick: () => actions.open("edit") });
  }
  if (!archived && (notStarted || status === "active")) {
    items.push({ icon: CalendarDots, label: "Change dates", onClick: () => actions.open("dates") });
  }
  if (!archived && status !== "cancelled") {
    items.push({
      icon: FileText,
      label: !contract ? "Make contract" : contract.signed_by_client ? "New contract version" : "Refresh contract",
      onClick: () => void actions.makeContract(),
    });
    if (contract) {
      items.push({ icon: PaperPlaneTilt, label: "Send contract", onClick: () => actions.open("send_contract") });
    }
    if (overview && money.clientOwes > 0) {
      items.push({ icon: HandCoins, label: "Record payment", onClick: () => actions.open("record_payment") });
      items.push({ icon: LinkIcon, label: "Copy payment link", onClick: () => void actions.copyPaymentLink() });
    }
  }
  if (overview && money.refundOwed > 0 && actions.canRefund) {
    items.push({ icon: ArrowUUpLeft, label: "Record refund", onClick: () => actions.open("record_refund") });
  }
  if (contract) {
    items.push({ icon: DownloadSimple, label: "Download contract", onClick: () => void actions.downloadContract() });
  }
  if (!archived && status === "active") {
    items.push({ icon: ArrowCounterClockwise, label: "Undo start", onClick: () => void actions.undoStart() });
    items.push({ icon: StopCircle, label: "End trip early", onClick: () => actions.open("check_in"), danger: true });
  }
  if (!archived && notStarted) {
    items.push({ icon: XCircle, label: "Cancel booking", onClick: () => actions.open("cancel"), danger: true });
  }
  if (archived) {
    items.push({ icon: ArrowCounterClockwise, label: "Restore booking", onClick: () => void actions.restore() });
  } else if (status === "completed" || status === "cancelled") {
    items.push({ icon: Archive, label: "Archive booking", onClick: () => void actions.archive(), danger: true });
  }

  const StepIcon = step ? STEP_ICON[step.key] : null;
  const stepBusy = Boolean(actions.busy);

  const stepButton =
    step && StepIcon ? (
      <button
        type="button"
        data-next-step={step.key}
        onClick={() => doStep(step.key)}
        disabled={stepBusy}
        className="inline-flex w-full items-center justify-center gap-2 rounded-ui bg-primary px-4 py-2.5 text-sm font-semibold text-on-brand shadow-card transition-opacity hover:opacity-90 disabled:opacity-60 sm:w-auto"
      >
        {stepBusy ? <Spinner size="sm" /> : <StepIcon size={18} weight="bold" aria-hidden="true" />}
        {step.label}
      </button>
    ) : null;
  const menu = items.length > 0 ? <ProfileMenu label="Booking actions" items={items} busy={stepBusy} /> : null;

  return { stepButton, menu };
}
