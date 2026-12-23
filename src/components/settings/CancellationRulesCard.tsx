// src/components/settings/CancellationRulesCard.tsx
// The agency's cancellation rules: how late a client may cancel for free, what a
// late cancel costs, and what a no-show costs. The booking page's Cancel window
// suggests the fee from these. Everyone sees them; the owner or an admin edits.
"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarX } from "@phosphor-icons/react";
import TextField from "@/components/forms/TextField";
import PortalCard from "@/components/partner/shared/PortalCard";
import { useAuth } from "@/context/auth-context";
import { getApiErrorMessage } from "@/lib/api-error";
import { cancellationRulesApi, type CancellationRules } from "@/lib/api/bookingDetail";
import toast from "@/lib/notifications";

const KEY = ["settings", "cancellation-rules"];

type Draft = { free_hours: string; late_fee_days: string; no_show_percent: string };
const toDraft = (r: CancellationRules): Draft => ({
  free_hours: String(r.free_hours),
  late_fee_days: String(r.late_fee_days),
  no_show_percent: String(r.no_show_percent),
});

const days = (n: number) => (n === 1 ? "1 day's" : `${n} days'`);

/** One-line summary of the rules, as the client would hear them. */
function summary(r: CancellationRules) {
  const free = r.free_hours > 0 ? `Free until ${r.free_hours} hours before pickup.` : "No free cancelling.";
  const late = r.late_fee_days > 0 ? ` After that, ${days(r.late_fee_days)} rental.` : " Late cancels are free too.";
  const noShow = ` No-show: ${r.no_show_percent}% of the booking.`;
  return free + late + noShow;
}

export default function CancellationRulesCard() {
  const { user } = useAuth();
  const canEdit = user?.role === "tenant_admin" || Boolean(user?.is_tenant_owner);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: cancellationRulesApi.get });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live updates refresh the saved rules, but never overwrite a form being edited.
  useEffect(() => {
    if (query.data && !editing) setDraft(toDraft(query.data));
  }, [query.data, editing]);

  const rules = query.data;
  const parsed = draft
    ? {
        free_hours: Number(draft.free_hours),
        late_fee_days: Number(draft.late_fee_days),
        no_show_percent: Number(draft.no_show_percent),
      }
    : null;
  const bad = {
    free_hours:
      parsed && !(Number.isInteger(parsed.free_hours) && parsed.free_hours >= 0 && parsed.free_hours <= 720)
        ? "A whole number of hours, 0 to 720."
        : undefined,
    late_fee_days:
      parsed && !(parsed.late_fee_days >= 0 && parsed.late_fee_days <= 30 && draft?.late_fee_days.trim() !== "")
        ? "0 to 30 days, e.g. 1 or 0.5."
        : undefined,
    no_show_percent:
      parsed &&
      !(Number.isInteger(parsed.no_show_percent) && parsed.no_show_percent >= 0 && parsed.no_show_percent <= 100)
        ? "A whole number, 0 to 100."
        : undefined,
  };
  const valid = parsed && !bad.free_hours && !bad.late_fee_days && !bad.no_show_percent;

  const set = (field: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditing(true);
    setDraft((d) => (d ? { ...d, [field]: e.target.value } : d));
  };

  const reset = () => {
    setEditing(false);
    setError(null);
    if (rules) setDraft(toDraft(rules));
  };

  const save = async () => {
    if (!parsed || !valid) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await cancellationRulesApi.save({
        ...parsed,
        late_fee_days: Math.round(parsed.late_fee_days * 10) / 10,
      });
      queryClient.setQueryData(KEY, saved);
      setEditing(false);
      toast.success("Cancellation rules saved.");
    } catch (e) {
      setError(getApiErrorMessage(e, "We couldn't save the cancellation rules."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PortalCard
      icon={CalendarX}
      title="Cancellation rules"
      description="The fee the Cancel window suggests. Staff can still change it for a single booking."
      footer={
        canEdit && editing ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={reset}
              className="rounded-ui border border-surface-border bg-surface px-3 py-2 text-sm font-semibold text-ink-primary transition-colors hover:bg-surface-hover disabled:opacity-60"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={saving || !valid}
              onClick={() => void save()}
              className="rounded-ui bg-primary px-3 py-2 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save rules"}
            </button>
          </div>
        ) : undefined
      }
    >
      {query.isError ? (
        <p className="text-sm text-ink-muted">The rules aren&apos;t available right now. Refresh to try again.</p>
      ) : !rules || !draft ? (
        <div className="h-20 animate-pulse rounded-ui bg-surface-sunken" aria-label="Loading cancellation rules" />
      ) : (
        <div className="space-y-4" data-cancel-rules>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              label="Free until (hours before pickup)"
              inputMode="numeric"
              type="number"
              min={0}
              max={720}
              step={1}
              disabled={!canEdit}
              value={draft.free_hours}
              onChange={set("free_hours")}
              error={bad.free_hours}
            />
            <TextField
              label="Late cancel costs (days of rental)"
              inputMode="decimal"
              type="number"
              min={0}
              max={30}
              step={0.5}
              disabled={!canEdit}
              value={draft.late_fee_days}
              onChange={set("late_fee_days")}
              error={bad.late_fee_days}
            />
            <TextField
              label="No-show costs (% of booking)"
              inputMode="numeric"
              type="number"
              min={0}
              max={100}
              step={1}
              disabled={!canEdit}
              value={draft.no_show_percent}
              onChange={set("no_show_percent")}
              error={bad.no_show_percent}
            />
          </div>
          <p className="text-sm font-medium text-ink-primary">
            {valid && parsed ? summary(parsed) : summary(rules)} If you cancel, it's always free for the client.
          </p>
          {error && <p className="text-sm font-medium text-danger-text">{error}</p>}
          <p className="text-sm text-ink-muted">
            {canEdit
              ? "Keep the Cancellation Policy clause in your contract below saying the same, so clients see the rule they're charged by."
              : "Only the owner or an admin can change these."}
          </p>
        </div>
      )}
    </PortalCard>
  );
}
