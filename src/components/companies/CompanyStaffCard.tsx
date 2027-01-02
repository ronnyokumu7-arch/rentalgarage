// src/components/companies/CompanyStaffCard.tsx
// The people who drive for this company. Each is a normal client, linked here; leaving keeps the history.
"use client";

import { useState } from "react";
import Link from "next/link";
import { PaperPlaneTilt, PencilSimple, UserMinus, UserPlus, UsersThree } from "@phosphor-icons/react";
import AddStaffModal from "@/components/companies/AddStaffModal";
import WorkEmailModal from "@/components/companies/WorkEmailModal";
import { useInvitedClientWindows } from "@/components/client/invite/useInvitedClientWindows";
import PortalCard from "@/components/partner/shared/PortalCard";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import PersonName from "@/components/ui/PersonName";
import StatusBadge from "@/components/ui/StatusBadge";
import { companiesApi, type Company, type CompanyMember } from "@/lib/api/companies";
import { getApiErrorMessage } from "@/lib/api-error";
import { invitedStatusInfo } from "@/lib/clients/invited";
import { formatDay } from "@/lib/format-date";
import toast from "@/lib/notifications";
import { displayPhone } from "@/lib/phone";
import { licenceStatus, verificationStatus } from "@/lib/status";
import { confirmAction } from "@/lib/utils/confirmAction";

interface Props {
  company: Company;
  members: CompanyMember[] | null;
  onChanged: () => void;
}

/** The invite windows take a client; an invited person's first and last name are in the full name. */
function asInvited(m: CompanyMember) {
  const [first, ...rest] = m.full_name.split(" ");
  return { ...m, id: m.client_id, phone: m.phone ?? "", first_name: first, last_name: rest.join(" ") };
}

export default function CompanyStaffCard({ company, members, onChanged }: Props) {
  const [adding, setAdding] = useState(false);
  const [emailing, setEmailing] = useState<CompanyMember | null>(null);
  const [showPast, setShowPast] = useState(false);
  const invited = useInvitedClientWindows(onChanged);
  const current = members?.filter((m) => !m.left_at) ?? [];
  const past = members?.filter((m) => m.left_at) ?? [];
  const canAdd = !company.is_archived && company.status !== "suspended" && company.status !== "rejected";

  const remove = async (m: CompanyMember) => {
    const ok = await confirmAction(
      `Remove ${m.full_name} from ${company.name}? They stay one of your clients, and their history is kept.`,
      { confirmLabel: "Remove" }
    );
    if (!ok) return;
    try {
      await companiesApi.removeMember(company.id, m.id);
      toast.success(`${m.full_name} no longer drives for ${company.name}`);
      onChanged();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't remove them. Try again."));
    }
  };

  return (
    <div id="staff" className="scroll-mt-24">
      <PortalCard
        icon={UsersThree}
        title="Staff drivers"
        description="Employees and chauffeurs who drive for them."
        action={
          canAdd && current.length > 0 ? (
            <Button size="sm" icon={UserPlus} onClick={() => setAdding(true)}>
              Add
            </Button>
          ) : undefined
        }
      >
        {members === null ? (
          <p className="text-sm text-ink-muted">Loading staff...</p>
        ) : current.length === 0 ? (
          <EmptyState
            compact
            icon={UsersThree}
            title="No staff drivers yet"
            description={
              canAdd
                ? "Link someone who is already a client, or send a new person their own link."
                : "Staff can be added once this company is in use again."
            }
            action={
              canAdd ? (
                <Button icon={UserPlus} onClick={() => setAdding(true)}>
                  Add a staff driver
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="divide-y divide-surface-border">
            {current.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <Avatar name={m.full_name} size="md" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/dashboard/clients/${m.client_id}`}
                    className="block truncate text-sm font-semibold text-ink-primary transition-colors hover:text-primary"
                  >
                    <PersonName name={m.full_name} />
                  </Link>
                  <p className="truncate text-xs text-ink-muted">
                    {m.work_email ?? displayPhone(m.phone) ?? "No phone"}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {m.client_archived ? (
                      <StatusBadge look="label" size="sm" tone="neutral" label="Archived client" />
                    ) : m.is_invited ? (
                      <StatusBadge look="label" size="sm" {...invitedStatusInfo(m)} />
                    ) : (
                      <>
                        <StatusBadge look="label" size="sm" {...verificationStatus(m)} />
                        <StatusBadge look="label" size="sm" {...licenceStatus(m.dl_expiry)} />
                      </>
                    )}
                  </div>
                </div>
                {!company.is_archived && (
                  <div className="flex shrink-0 items-center gap-1">
                    {m.is_invited && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={PaperPlaneTilt}
                        aria-label={`Invite link for ${m.full_name}`}
                        title="Invite link"
                        onClick={() => void invited.open(asInvited(m))}
                      />
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={PencilSimple}
                      aria-label={`Work email of ${m.full_name}`}
                      title="Work email"
                      onClick={() => setEmailing(m)}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={UserMinus}
                      aria-label={`Remove ${m.full_name}`}
                      title="Remove from company"
                      onClick={() => void remove(m)}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {past.length > 0 && (
          <div className="mt-4 border-t border-surface-border pt-4">
            <button
              type="button"
              aria-expanded={showPast}
              onClick={() => setShowPast((v) => !v)}
              className="text-sm font-semibold text-primary hover:underline"
            >
              {showPast ? "Hide past staff" : `Show past staff (${past.length})`}
            </button>
            {showPast && (
              <ul className="mt-2 divide-y divide-surface-border">
                {past.map((m) => (
                  <li key={m.id} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                    <Link
                      href={`/dashboard/clients/${m.client_id}`}
                      className="min-w-0 truncate text-ink-secondary transition-colors hover:text-primary"
                    >
                      {m.full_name}
                    </Link>
                    <span className="shrink-0 text-xs text-ink-muted">
                      {formatDay(m.joined_at)} to {formatDay(m.left_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </PortalCard>

      {adding && (
        <AddStaffModal
          company={company}
          linkedIds={current.map((m) => m.client_id)}
          onClose={() => setAdding(false)}
          onChanged={onChanged}
        />
      )}
      {emailing && (
        <WorkEmailModal company={company} member={emailing} onClose={() => setEmailing(null)} onSaved={onChanged} />
      )}
      {invited.windows}
    </div>
  );
}
