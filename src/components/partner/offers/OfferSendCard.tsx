// src/components/partner/offers/OfferSendCard.tsx
// What's still needed, then send the car to the agency (or withdraw it).
"use client";

import { CheckCircle, Circle, PaperPlaneTilt } from "@phosphor-icons/react";
import Spinner from "@/components/ui/Spinner";
import PortalCard from "@/components/partner/shared/PortalCard";
import type { CarOffer } from "@/lib/partner/types";

// Must match the backend's wording (app/partners/car_submissions.py missing_items).
const ALL = [
  "How you want to be paid",
  "Mileage now",
  "Insurance policy number",
  "Insurance expiry date",
  "Insurance document",
  "Inspection report",
] as const;

interface Props {
  offer: CarOffer;
  sending: boolean;
  withdrawing: boolean;
  onSend: () => void;
  onWithdraw: () => void;
}

export default function OfferSendCard({ offer, sending, withdrawing, onSend, onWithdraw }: Props) {
  const missing = new Set(offer.missing);
  const expired = missing.has("Insurance that hasn't expired");
  const ready = offer.missing.length === 0;
  const again = offer.status === "changes_requested";

  return (
    <PortalCard
      icon={PaperPlaneTilt}
      title={again ? "Send it again" : "Send for review"}
      description={
        ready ? "Everything's in. Your agency will take it from here." : "A few things before you can send it."
      }
    >
      <ul className="space-y-2.5">
        {ALL.map((item) => {
          const done = !missing.has(item) && !(item === "Insurance expiry date" && expired);
          return (
            <li
              key={item}
              className={`flex items-center gap-2.5 text-sm ${done ? "text-ink-primary" : "text-ink-muted"}`}
            >
              {done ? (
                <CheckCircle size={18} weight="fill" aria-hidden="true" className="shrink-0 text-success" />
              ) : (
                <Circle size={18} aria-hidden="true" className="shrink-0 text-ink-faint" />
              )}
              {item === "Insurance expiry date" && expired ? "Insurance that hasn't expired" : item}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 flex items-center gap-2.5 text-sm text-ink-muted">
        {offer.has_service_doc ? (
          <CheckCircle size={18} weight="fill" aria-hidden="true" className="shrink-0 text-success" />
        ) : (
          <Circle size={18} aria-hidden="true" className="shrink-0 text-ink-faint" />
        )}
        <span className={offer.has_service_doc ? "text-ink-primary" : undefined}>Service record</span>
        <span className="text-xs text-ink-subtle">Optional</span>
      </p>
      <div className="mt-6 space-y-3">
        <button
          type="button"
          onClick={onSend}
          disabled={!ready || sending}
          className="btn-primary flex w-full items-center justify-center gap-2 rounded-ui py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? (
            <Spinner size="sm" color="white" />
          ) : (
            <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" />
          )}
          {sending ? "Sending..." : again ? "Send again" : "Send to my agency"}
        </button>
        <button
          type="button"
          onClick={onWithdraw}
          disabled={withdrawing}
          className="w-full rounded-ui py-2 text-xs font-semibold text-ink-muted transition-colors hover:text-danger-text disabled:opacity-50"
        >
          {withdrawing ? "Withdrawing..." : "Withdraw this car"}
        </button>
      </div>
    </PortalCard>
  );
}
