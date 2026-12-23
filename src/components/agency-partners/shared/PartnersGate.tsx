// src/components/agency-partners/shared/PartnersGate.tsx
// What to show instead of partner screens: non-admins, missing partner, load errors.
import Link from "next/link";
import { ArrowClockwise, LockKey, MagnifyingGlass, WarningCircle } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import { PARTNERS_PATH } from "@/lib/agency-partners/format";

type GateReason = "not-admin" | "not-found" | "failed";

export default function PartnersGate({ reason, onRetry }: { reason: GateReason; onRetry?: () => void }) {
  if (reason === "not-admin") {
    return (
      <EmptyState
        icon={LockKey}
        title="Admins only"
        description="Partners, their agreements and payouts are managed by your agency's admins."
      />
    );
  }
  if (reason === "not-found") {
    return (
      <EmptyState
        icon={MagnifyingGlass}
        title="Partner not found"
        description="This partner doesn't exist or isn't part of your agency."
        action={
          <Link href={PARTNERS_PATH} className="btn-primary px-4 py-2 rounded-ui text-sm font-semibold">
            Back to partners
          </Link>
        }
      />
    );
  }
  return (
    <EmptyState
      icon={WarningCircle}
      title="Couldn't load partners"
      description="Check your connection and try again."
      action={
        onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="btn-outline px-4 py-2 rounded-ui text-sm font-semibold flex items-center gap-2"
          >
            <ArrowClockwise size={16} aria-hidden="true" />
            Try again
          </button>
        )
      }
    />
  );
}
