// src/components/partner/settings/SendPayoutDetails.tsx
// No payout details yet: tell the partner to send them to the agency, with a way to do it.
import { EnvelopeSimple, Phone, WarningCircle } from "@phosphor-icons/react";
import type { PortalAgency } from "@/lib/partner/types";

export default function SendPayoutDetails({ agency }: { agency?: PortalAgency }) {
  const name = agency?.name ?? "your agency";
  const subject = encodeURIComponent("My payout details");
  return (
    <div className="mb-4 rounded-ui border border-warning-border bg-warning-bg p-5">
      <p className="flex items-start gap-2 text-sm font-semibold text-ink-primary">
        <WarningCircle size={18} weight="fill" aria-hidden="true" className="mt-px shrink-0 text-warning-text" />
        Send your payout details so you can be paid
      </p>
      <p className="mt-1 pl-[26px] text-sm text-ink-secondary">
        Tell {name} your M-Pesa number, or your bank name, account number and account name. They add them here for you.
      </p>
      {(agency?.phone || agency?.email) && (
        <div className="mt-4 flex flex-col gap-2 pl-[26px] sm:flex-row">
          {agency.phone && (
            <a
              href={`tel:${agency.phone}`}
              className="btn-outline inline-flex items-center justify-center gap-2 rounded-ui bg-surface px-4 py-2 text-sm font-semibold"
            >
              <Phone size={16} weight="bold" aria-hidden="true" />
              Call {agency.phone}
            </a>
          )}
          {agency.email && (
            <a
              href={`mailto:${agency.email}?subject=${subject}`}
              className="btn-ghost inline-flex items-center justify-center gap-2 rounded-ui px-4 py-2 text-sm font-semibold"
            >
              <EnvelopeSimple size={16} weight="bold" aria-hidden="true" />
              Email them
            </a>
          )}
        </div>
      )}
    </div>
  );
}
