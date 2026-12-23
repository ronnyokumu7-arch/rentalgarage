// src/components/partner/overview/NotStartedHero.tsx
// Before the partnership starts there's no payout to show yet.
import { Handshake } from "@phosphor-icons/react";
import { formatDay } from "@/lib/partner/format";
import type { PortalAgreement } from "@/lib/partner/types";

export default function NotStartedHero({
  agreement,
  agencyName,
}: {
  agreement: PortalAgreement | null;
  agencyName: string;
}) {
  const starts = agreement && agreement.status === "active" ? agreement.starts_on : null;
  return (
    <div className="relative min-w-0 overflow-hidden rounded-ui bg-gradient-brand p-6 text-on-brand shadow-xl sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-on-brand/10 blur-3xl"
      />
      <div className="relative space-y-3">
        <Handshake size={32} weight="duotone" aria-hidden="true" />
        <p className="text-2xl font-bold">
          {starts ? `Your partnership starts on ${formatDay(starts)}` : "Your partnership is being set up"}
        </p>
        <p className="max-w-lg text-sm text-on-brand/80">
          {starts
            ? "From that day, every day your cars spend with a client earns you money. Your first payout date will show here."
            : `${agencyName} is getting your agreement ready. You'll see your earnings and payouts here as soon as it starts.`}
        </p>
      </div>
    </div>
  );
}
