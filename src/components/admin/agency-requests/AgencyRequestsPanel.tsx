// src/components/admin/agency-requests/AgencyRequestsPanel.tsx
// Super-admin → Agencies → Requests: demo requests from rentalgarage.co.ke.
// New / Approved / Rejected filters; Create agency opens the onboarding form
// filled in from the request; Reject keeps a private note and tells no one.
"use client";

import { useState } from "react";
import { CheckCircle, Tray, XCircle, Sparkle } from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Modal from "@/components/ui/Modal";
import SkeletonCard from "@/components/ui/SkeletonCard";
import ToolbarBadge from "@/components/ui/ToolbarBadge";
import type { AgencyRequest } from "@/lib/api/agencyRequests";
import type { AgencyRequestStatus } from "@/lib/status";
import { useAgencyRequests } from "@/hooks/admin/useAgencyRequests";
import AgencyRequestCard from "./AgencyRequestCard";

const FILTERS: { id: AgencyRequestStatus; label: string; tone: "brand" | "success" | "neutral"; icon: typeof Tray }[] = [
  { id: "new", label: "New", tone: "brand", icon: Sparkle },
  { id: "approved", label: "Approved", tone: "success", icon: CheckCircle },
  { id: "rejected", label: "Rejected", tone: "neutral", icon: XCircle },
];

const EMPTY: Record<AgencyRequestStatus, { title: string; description: string }> = {
  new: {
    title: "No new requests",
    description: "When an agency asks for a demo on rentalgarage.co.ke, it shows up here and you get an email.",
  },
  approved: { title: "None approved yet", description: "Requests you create an agency from are kept here." },
  rejected: { title: "None rejected", description: "Requests you turn down are kept here with your note." },
};

const NOTE_CLASS =
  "w-full px-3.5 py-3 rounded-ui border border-surface-border bg-surface text-ink-primary placeholder-ink-subtle focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm resize-y";

export default function AgencyRequestsPanel() {
  const { status, setStatus, items, counts, loading, savingId, review } = useAgencyRequests();
  const [rejecting, setRejecting] = useState<AgencyRequest | null>(null);
  const [note, setNote] = useState("");

  const openReject = (request: AgencyRequest) => {
    setNote("");
    setRejecting(request);
  };

  const confirmReject = async () => {
    if (!rejecting) return;
    if (await review(rejecting.id, "rejected", note.trim() || null)) setRejecting(null);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Show requests">
        {FILTERS.map((f) => (
          <ToolbarBadge
            key={f.id}
            label={f.label}
            value={counts[f.id]}
            tone={f.tone}
            icon={f.icon}
            active={status === f.id}
            onClick={() => setStatus(f.id)}
          />
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={Tray} title={EMPTY[status].title} description={EMPTY[status].description} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((request) => (
            <AgencyRequestCard
              key={request.id}
              request={request}
              saving={savingId === request.id}
              onReject={openReject}
              onReopen={(r) => void review(r.id, "new")}
            />
          ))}
        </div>
      )}

      <Modal
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        closeDisabled={savingId !== null}
        size="sm"
        title="Reject this request?"
        subtitle={rejecting ? `${rejecting.agency_name} won't be told. You can move it back to New later.` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejecting(null)} disabled={savingId !== null}>
              Cancel
            </Button>
            <Button variant="danger" icon={XCircle} loading={savingId !== null} onClick={confirmReject}>
              Reject
            </Button>
          </div>
        }
      >
        <label className="block">
          <span className="block text-2xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
            Private note (optional)
          </span>
          <textarea
            rows={3}
            maxLength={2000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Looks like spam"
            className={NOTE_CLASS}
          />
        </label>
      </Modal>
    </section>
  );
}
