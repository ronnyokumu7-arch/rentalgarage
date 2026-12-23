// src/components/partner/contract/SignContractBanner.tsx
// On the overview: a contract or add-on is waiting for the partner's signature.
import Link from "next/link";
import { ArrowRight, Signature } from "@phosphor-icons/react";
import type { PartnerContract } from "@/lib/partner-contract/types";

export default function SignContractBanner({
  contract,
  agencyName,
}: {
  contract: PartnerContract;
  agencyName?: string;
}) {
  return (
    <Link
      href={`/partner/contract/${contract.id}`}
      className="group flex items-center gap-4 rounded-ui border border-warning-border bg-warning-bg p-4 transition-shadow hover:shadow-md sm:p-5"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-surface text-warning-text">
        <Signature size={24} weight="duotone" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink-primary">
          {contract.kind === "addendum"
            ? "An add-on to your contract is ready to sign"
            : "Your contract is ready to sign"}
        </span>
        <span className="block text-sm text-ink-secondary">
          {agencyName ?? "Your agency"} sent {contract.reference}
          {contract.kind === "addendum" ? " with new cars or new rates" : ""}. Read it, then sign or ask for changes.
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
