// src/components/booking-detail/BookingContractCard.tsx
// The rental contract: where signing stands, and the buttons to make, send or download it.
import {
  ArrowsClockwise,
  DownloadSimple,
  FileText,
  Link as LinkIcon,
  PaperPlaneTilt,
  SealCheck,
  Signature,
} from "@phosphor-icons/react";
import ProfileFact from "@/components/my-profile/ProfileFact";
import PortalCard from "@/components/partner/shared/PortalCard";
import StatusBadge from "@/components/ui/StatusBadge";
import type { BookingActions } from "@/hooks/booking-detail/useBookingActions";
import type { BookingOverview } from "@/lib/api/bookingDetail";
import { dateTime } from "@/lib/booking-detail/format";
import { contractStatus } from "@/lib/status";
import type { ContractVersionStatus } from "@/lib/api/bookingDetail";
import type { Booking } from "@/lib/types";

const button =
  "inline-flex items-center gap-2 rounded-ui border border-surface-border bg-surface px-3 py-2 text-sm font-semibold text-ink-primary transition-colors hover:bg-surface-hover disabled:opacity-60";
const primary =
  "inline-flex items-center gap-2 rounded-ui bg-primary px-3 py-2 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:opacity-60";

// Plain status words (no pills), as on the public check page.
const VERSION_STATUS: Record<ContractVersionStatus, { text: string; tone: string }> = {
  valid: { text: "Valid", tone: "text-success-text" },
  awaiting_signature: { text: "Awaiting signature", tone: "text-warning-text" },
  expired: { text: "Expired", tone: "text-danger-text" },
  cancelled: { text: "Cancelled", tone: "text-ink-muted" },
};

interface Props {
  booking: Booking;
  overview: BookingOverview | null;
  failed: boolean;
  actions: BookingActions;
}

export default function BookingContractCard({ booking, overview, failed, actions }: Props) {
  const contract = overview?.contract ?? null;
  const signed = Boolean(overview?.readiness.contract_signed);
  const closed = booking.status === "cancelled" || booking.is_archived;
  const busy = Boolean(actions.busy);

  let body;
  if (failed) {
    body = (
      <p className="text-sm text-ink-muted">
        The contract isn&apos;t available right now. Refresh the page to try again.
      </p>
    );
  } else if (!overview) {
    body = <div className="h-16 animate-pulse rounded-ui bg-surface-sunken" aria-label="Loading contract" />;
  } else if (!contract) {
    body = (
      <div className="space-y-3">
        <p className="text-sm text-ink-muted">
          {closed
            ? "This booking never had a contract."
            : "No contract yet. Make it, then send it to the client to sign."}
        </p>
        {!closed && (
          <button type="button" className={primary} disabled={busy} onClick={() => void actions.makeContract()}>
            <FileText size={16} weight="bold" aria-hidden="true" /> Make contract
          </button>
        )}
      </div>
    );
  } else {
    const status = contractStatus(contract.status, contract.signed_by_client, contract.handover_signed_at);
    const version = contract.version ?? 1;
    const versions = contract.versions ?? [];
    // Signed before, booking changed since: waiting for the client to sign the new version.
    const resign = !closed && versions.length > 0 && !contract.signed_by_client && contract.status !== "void";
    body = (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold text-ink-primary">{contract.contract_number}</span>
          {version > 1 && <span className="text-sm font-semibold text-ink-muted">Version {version}</span>}
          <StatusBadge {...status} />
        </div>
        {resign && (
          <div className="flex items-start gap-3 rounded-ui border border-warning-border bg-warning-bg p-4">
            <ArrowsClockwise size={20} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-warning-text" />
            <div>
              <p className="text-sm font-bold text-warning-text">The client needs to sign again</p>
              <p className="mt-0.5 text-sm text-warning-text">
                The booking changed after they signed. Version {version} has the latest details; send them the same
                link. What they signed before is kept below.
              </p>
            </div>
          </div>
        )}
        <dl className="divide-y divide-surface-border">
          {contract.version_status && (
            <ProfileFact
              label={`Version ${version}`}
              value={`${VERSION_STATUS[contract.version_status].text}${
                contract.has_original
                  ? " · original kept"
                  : contract.signed_before_originals
                    ? " · signed before originals were kept"
                    : ""
              }`}
            />
          )}
          <ProfileFact
            label="Client signed"
            value={contract.client_signed_at ? dateTime(contract.client_signed_at) : signed ? "Yes" : "Not yet"}
          />
          {contract.handover_needed && (
            <ProfileFact
              label="Car checklist"
              value={
                contract.handover_signed_at ? `Signed ${dateTime(contract.handover_signed_at)}` : "Signed at pickup"
              }
            />
          )}
          <ProfileFact
            label="Signing link"
            value={contract.share_link_active ? "Active" : signed ? "Not needed" : "Not made yet"}
          />
        </dl>
        <div className="flex flex-wrap gap-2">
          {!closed && (!signed || (contract.handover_needed && !contract.handover_signed_at)) && (
            <button type="button" className={primary} disabled={busy} onClick={() => actions.open("send_contract")}>
              <PaperPlaneTilt size={16} weight="bold" aria-hidden="true" /> Send to client
            </button>
          )}
          {!closed && contract.share_link_active && (
            <button type="button" className={button} disabled={busy} onClick={() => void actions.copyContractLink()}>
              <LinkIcon size={16} weight="bold" aria-hidden="true" /> Copy link
            </button>
          )}
          <button type="button" className={button} disabled={busy} onClick={() => void actions.downloadContract()}>
            <DownloadSimple size={16} weight="bold" aria-hidden="true" /> Download
          </button>
          {contract.has_original && (
            <button
              type="button"
              className={button}
              disabled={busy}
              onClick={() => void actions.downloadContractOriginal(version)}
            >
              <SealCheck size={16} weight="bold" aria-hidden="true" /> Original
            </button>
          )}
        </div>
        {versions.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Signed earlier</h3>
            <ul className="mt-2 divide-y divide-surface-border" data-contract-versions>
              {versions.map((v) => (
                <li key={v.version} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-primary">
                      Version {v.version}
                      {v.status && (
                        <span className={`ml-2 font-semibold ${VERSION_STATUS[v.status].tone}`}>
                          {VERSION_STATUS[v.status].text}
                        </span>
                      )}
                      {v.pickup_at && v.return_at ? ` · ${dateTime(v.pickup_at)} → ${dateTime(v.return_at)}` : ""}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {v.client_signed_at ? `Signed ${dateTime(v.client_signed_at)}. ` : ""}
                      Replaced {dateTime(v.replaced_at)}
                      {v.reason ? `: ${v.reason}` : ""}.
                    </p>
                  </div>
                  {v.has_original ? (
                    <button
                      type="button"
                      className={button}
                      disabled={busy}
                      onClick={() => void actions.downloadContractOriginal(v.version)}
                    >
                      <SealCheck size={16} weight="bold" aria-hidden="true" /> Original
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={button}
                      disabled={busy}
                      onClick={() => void actions.downloadContractVersion(v.version)}
                    >
                      <DownloadSimple size={16} weight="bold" aria-hidden="true" /> Version {v.version}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <div id="booking-contract" className="scroll-mt-24">
      <PortalCard
        icon={Signature}
        title="Contract"
        description="The client signs it before pickup, and the car checklist at pickup."
      >
        {body}
      </PortalCard>
    </div>
  );
}
