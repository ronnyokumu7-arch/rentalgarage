// src/components/partner/overview/PayoutDetailsBanner.tsx
// On the overview: the agency has nowhere to send the partner's money yet.
import Link from "next/link";
import { ArrowRight, Wallet } from "@phosphor-icons/react";

export default function PayoutDetailsBanner({ agencyName }: { agencyName?: string }) {
  return (
    <Link
      href="/partner/settings"
      className="group flex items-center gap-4 rounded-ui border border-warning-border bg-warning-bg p-4 transition-shadow hover:shadow-md sm:p-5"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-surface text-warning-text">
        <Wallet size={24} weight="duotone" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink-primary">Add where you&apos;re paid</span>
        <span className="block text-sm text-ink-secondary">
          {agencyName ?? "Your agency"} doesn&apos;t have your M-Pesa or bank details yet. Send them so your payouts can
          reach you.
        </span>
      </span>
      <ArrowRight
        size={18}
        weight="bold"
        aria-hidden="true"
        className="shrink-0 text-warning-text transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}
