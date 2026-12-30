// src/components/contract-check/CheckVersions.tsx
// Every version of the agreement, newest first, with its status.
import type { PublicContractCheck } from "@/lib/api/contracts";
import { CHECK_STATUS, checkDay } from "@/lib/contract-check";

export default function CheckVersions({ versions }: { versions: PublicContractCheck["versions"] }) {
  return (
    <ul className="divide-y divide-surface-border border-y border-surface-border" data-check-versions>
      {versions.map((v) => {
        const status = CHECK_STATUS[v.status];
        return (
          <li key={v.version} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink-primary">
                Version {v.version} <span className={`ml-2 ${status.tone}`}>{status.text}</span>
              </p>
              <p className="text-xs text-ink-muted">
                {status.note}
                {v.replaced_at ? ` Replaced ${checkDay(v.replaced_at)}.` : ""}
              </p>
            </div>
            <div className="text-right text-xs text-ink-muted">
              <p>{v.signed_at ? `Signed ${checkDay(v.signed_at)}` : "Not signed"}</p>
              <p>{v.has_original ? "Original kept" : v.signed_at ? "Signed before originals were kept" : ""}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
