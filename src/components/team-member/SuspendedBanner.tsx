// src/components/team-member/SuspendedBanner.tsx
// Shown at the top while an account is suspended.
import { Prohibit } from "@phosphor-icons/react";
import type { User } from "@/lib/types";

export default function SuspendedBanner({
  user,
  onReactivate,
  busy,
}: {
  user: User;
  onReactivate?: () => void;
  busy: boolean;
}) {
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-ui border border-warning-border bg-warning-bg p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <Prohibit size={22} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-warning-text" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-warning-text">This account is suspended</p>
          <p className="mt-0.5 text-sm text-warning-text">
            {user.full_name} can&apos;t sign in.{user.suspension_reason ? ` Reason: ${user.suspension_reason}` : ""}
          </p>
        </div>
      </div>
      {onReactivate && (
        <button
          type="button"
          onClick={onReactivate}
          disabled={busy}
          className="shrink-0 rounded-ui bg-primary px-4 py-2 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          Reactivate
        </button>
      )}
    </div>
  );
}
