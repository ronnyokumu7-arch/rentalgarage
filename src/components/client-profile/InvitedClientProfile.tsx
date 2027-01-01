// src/components/client-profile/InvitedClientProfile.tsx
// The profile page of an Invited client (link sent, not filled in yet): there
// is nothing to show but who they are and their link, so the page offers the
// same three things as their row: Share invite link, New link, Delete.
"use client";

import { useRouter } from "next/navigation";
import { ArrowsClockwise, PaperPlaneTilt, Phone, Trash } from "@phosphor-icons/react";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import Label from "@/components/ui/Label";
import PersonName from "@/components/ui/PersonName";
import { useInvitedClientWindows } from "@/components/client/invite/useInvitedClientWindows";
import { inviteDaysLeft, invitedStatusInfo } from "@/lib/clients/invited";
import { displayPhone } from "@/lib/phone";
import type { Client } from "@/lib/types";

export default function InvitedClientProfile({ client, onChanged }: { client: Client; onChanged: () => void }) {
  const router = useRouter();
  const invited = useInvitedClientWindows(onChanged, () => router.push("/dashboard/clients?status=invited"));
  const expired = inviteDaysLeft(client) !== null;

  return (
    <div className="rounded-ui border border-surface-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h2 className="text-xl font-bold text-ink-primary">
            <PersonName name={client.full_name} />
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge {...invitedStatusInfo(client)} />
            {client.phone && <Label icon={Phone}>{displayPhone(client.phone)}</Label>}
          </div>
          <p className="max-w-lg text-sm text-ink-muted">
            {expired
              ? "Their invite link expired before they filled it in. Make a new link to keep them, or delete them."
              : "They haven't filled in their invite link yet. Their details, documents and trips show here once they do."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:shrink-0 sm:justify-end">
          {!expired && (
            <Button icon={PaperPlaneTilt} onClick={() => invited.openShare(client)}>
              Share invite link
            </Button>
          )}
          <Button
            variant={expired ? "primary" : "secondary"}
            icon={ArrowsClockwise}
            onClick={() => invited.openRenew(client)}
          >
            New link
          </Button>
          <Button variant="danger" icon={Trash} onClick={() => invited.remove(client)}>
            Delete
          </Button>
        </div>
      </div>
      {invited.windows}
    </div>
  );
}
