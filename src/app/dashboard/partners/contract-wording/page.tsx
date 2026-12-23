// src/app/dashboard/partners/contract-wording/page.tsx
// The agency's partner contract wording. New contracts use it; sent ones keep their own copy.
"use client";

import { useState } from "react";
import { ArrowLeft, FloppyDisk, Plus, Scroll } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ClauseEditor from "@/components/agency-partners/contract/ClauseEditor";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import FormAlert from "@/components/auth/FormAlert";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import PageHeader from "@/components/ui/PageHeader";
import SkeletonCard from "@/components/ui/SkeletonCard";
import Spinner from "@/components/ui/Spinner";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { useContractWording } from "@/hooks/agency-partners/useContractWording";
import { PARTNERS_PATH } from "@/lib/agency-partners/format";

const SUBTITLE = "What partners read and sign. New contracts use it; contracts already sent keep their wording.";

export default function ContractWordingPage() {
  const router = useRouter();
  const { isAdmin, ready } = useAgencyPartnerScope();
  const w = useContractWording();
  const [confirmReset, setConfirmReset] = useState(false);

  useSetPageHeader("Contract wording", SUBTITLE);

  if (ready && !isAdmin) return <PartnersGate reason="not-admin" />;
  if (w.failed) return <PartnersGate reason="failed" onRetry={w.retry} />;

  let shown = 0;
  return (
    <div className="space-y-6 pb-28">
      <Link
        href={PARTNERS_PATH}
        className="group inline-flex items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-primary sm:hidden"
      >
        <ArrowLeft
          size={16}
          weight="bold"
          aria-hidden="true"
          className="transition-transform group-hover:-translate-x-0.5"
        />
        Partners
      </Link>
      <PageHeader
        title="Contract wording"
        subtitle={SUBTITLE}
        icon={Scroll}
        onBack={() => router.push(PARTNERS_PATH)}
        backLabel="Back to partners"
        className="hidden sm:block"
      />

      {w.loading || !w.draft ? (
        <SkeletonCard variant="card" rows={8} />
      ) : (
        <div className="mx-auto max-w-4xl space-y-4">
          <div className="flex flex-col gap-3 rounded-ui border border-surface-border bg-surface-hover px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-secondary">
              {w.customised
                ? "You're using your own wording."
                : "You're using the standard wording, written in plain English."}{" "}
              The parties, start date, payday and each car&apos;s rate are added to every contract for you.
            </p>
            {w.customised && (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="shrink-0 text-xs font-semibold text-ink-muted transition-colors hover:text-primary"
              >
                Go back to the standard wording
              </button>
            )}
          </div>

          <ol className="space-y-4">
            {w.draft.map((clause, i) => (
              <ClauseEditor
                key={clause.uid}
                clause={clause}
                number={clause.is_active ? ++shown : null}
                isFirst={i === 0}
                isLast={i === w.draft!.length - 1}
                isStandard={w.isDefaultWording(clause)}
                onChange={(change) => w.patch(clause.uid, change)}
                onMove={(by) => w.move(clause.uid, by)}
                onRemove={() => w.remove(clause.uid)}
                onRestore={() => clause.key && w.restore(clause.uid, clause.key)}
              />
            ))}
          </ol>

          <button
            type="button"
            onClick={w.add}
            className="flex w-full items-center justify-center gap-2 rounded-ui border border-dashed border-surface-border py-4 text-sm font-semibold text-ink-secondary transition-colors hover:border-primary hover:text-primary"
          >
            <Plus size={16} weight="bold" aria-hidden="true" />
            Add a clause
          </button>

          {w.missing.length > 0 && (
            <div className="space-y-3 rounded-ui border border-surface-border bg-surface px-5 py-4">
              <p className="text-sm text-ink-secondary">
                Standard clauses your wording doesn&apos;t have. Add any you want, then save.
              </p>
              <ul className="flex flex-wrap gap-2">
                {w.missing.map((d) => (
                  <li key={d.key}>
                    <button
                      type="button"
                      onClick={() => d.key && w.addStandard(d.key)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-surface-border px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-primary hover:text-primary"
                    >
                      <Plus size={12} weight="bold" aria-hidden="true" />
                      {d.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {w.dirty && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-surface-border bg-surface/95 px-4 py-4 shadow-card backdrop-blur sm:px-6">
          <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              {w.noneOn ? (
                <FormAlert tone="error">Keep at least one clause switched on.</FormAlert>
              ) : w.error ? (
                <FormAlert tone="error">{w.error}</FormAlert>
              ) : (
                <p className="text-sm text-ink-secondary">You have unsaved changes.</p>
              )}
            </div>
            <div className="flex shrink-0 gap-3">
              <button
                type="button"
                onClick={w.discard}
                disabled={w.saving}
                className="rounded-ui border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => void w.save()}
                disabled={!w.canSave || w.saving}
                className="btn-primary flex items-center gap-2 rounded-ui px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                {w.saving ? (
                  <Spinner size="sm" color="white" />
                ) : (
                  <FloppyDisk size={16} weight="bold" aria-hidden="true" />
                )}
                {w.saving ? "Saving…" : "Save wording"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          void w.resetAll();
        }}
        loading={w.saving}
        variant="danger"
        title="Go back to the standard wording?"
        message="Your edits and your own clauses will be removed. Contracts already sent keep their wording."
        confirmLabel="Use standard wording"
      />
    </div>
  );
}
