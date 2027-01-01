// src/components/client/invite/useInvitedClientWindows.tsx
// What an Invited client row offers (desktop table and phone list alike):
// Share invite link, New link (with the name and phone corrected, e.g. to
// reuse the spot for someone else) and Delete for good. Returns the row
// actions and the windows to render once.
"use client";

import { useState, type ReactNode } from "react";
import { ArrowsClockwise, PaperPlaneTilt, Trash } from "@phosphor-icons/react/ssr";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import ShareLinkButtons from "@/components/ui/ShareLinkButtons";
import type { RowAction } from "@/components/ui/DataTable";
import ClientInviteFields, { inviteReady, type InviteFormValue } from "@/components/client/invite/ClientInviteFields";
import { clientInvitesApi, type ClientInvite } from "@/lib/api/clientInvites";
import { clientsApi } from "@/lib/api/clients";
import { inviteShare } from "@/lib/clients/invite-share";
import { inviteDaysLeft } from "@/lib/clients/invited";
import { normalizePersonName } from "@/lib/client-name";
import { formatDay } from "@/lib/format-date";
import { confirmAction } from "@/lib/utils/confirmAction";
import { errorToastShown } from "@/lib/api-client";
import { APP_MESSAGES } from "@/lib/app-messages";
import toast from "@/lib/notifications";
import type { Client } from "@/lib/types";

type Invited = Pick<Client, "id" | "full_name" | "phone"> &
  Partial<Pick<Client, "first_name" | "last_name" | "is_invited" | "invite_expires_at">>;

/** `onDeleted` runs instead of `onChanged` after a delete (e.g. leave the profile page). */
export function useInvitedClientWindows(onChanged: () => void, onDeleted?: () => void) {
  const [sharing, setSharing] = useState<{ client: Invited; invite: ClientInvite | null } | null>(null);
  const [renewing, setRenewing] = useState<{ client: Invited; value: InviteFormValue } | null>(null);
  const [busy, setBusy] = useState(false);

  const openShare = async (client: Invited) => {
    setSharing({ client, invite: null });
    try {
      const res = await clientInvitesApi.forClient(client.id);
      setSharing({ client, invite: res.data });
    } catch (error) {
      setSharing(null);
      if (!errorToastShown(error)) toast.error(APP_MESSAGES.inviteGenerationFailed);
    }
  };

  const openRenew = (client: Invited) =>
    setRenewing({
      client,
      value: {
        first_name: client.first_name ?? "",
        last_name: client.last_name ?? "",
        phone: client.phone ?? "",
        ttl_days: 7,
      },
    });

  const remove = async (client: Invited) => {
    const ok = await confirmAction(
      `Delete ${client.full_name}? Their invite link stops working and the row is removed for good.`
    );
    if (!ok) return;
    try {
      await clientsApi.delete(client.id);
      toast.success(`${client.full_name} deleted`);
      (onDeleted ?? onChanged)();
    } catch (error) {
      if (!errorToastShown(error)) toast.error("Couldn't delete this client. Try again.");
    }
  };

  const submitRenew = async () => {
    if (!renewing || !inviteReady(renewing.value)) return;
    setBusy(true);
    try {
      const { value, client } = renewing;
      const res = await clientInvitesApi.renew(client.id, {
        first_name: normalizePersonName(value.first_name),
        last_name: normalizePersonName(value.last_name),
        phone: value.phone,
        ttl_days: value.ttl_days,
      });
      setRenewing(null);
      onChanged();
      setSharing({
        client: { ...client, full_name: `${value.first_name} ${value.last_name}`.trim() },
        invite: res.data,
      });
    } catch (error) {
      if (!errorToastShown(error)) toast.error(APP_MESSAGES.inviteGenerationFailed);
    } finally {
      setBusy(false);
    }
  };

  /** Row click: share a link that still works, otherwise make a new one. */
  const open = (client: Invited) => (inviteDaysLeft(client) === null ? openShare(client) : openRenew(client));

  const actionsFor = (client: Invited): RowAction<Invited>[] => {
    const expired = inviteDaysLeft(client) !== null;
    return [
      ...(expired
        ? []
        : [
            {
              label: "Share invite link",
              icon: PaperPlaneTilt,
              variant: "primary" as const,
              onClick: () => openShare(client),
            },
          ]),
      {
        label: "New link",
        icon: ArrowsClockwise,
        variant: expired ? ("primary" as const) : ("default" as const),
        onClick: () => openRenew(client),
      },
      { label: "Delete", icon: Trash, variant: "danger" as const, separator: true, onClick: () => remove(client) },
    ];
  };

  const invite = sharing?.invite;
  const windows: ReactNode = (
    <>
      <Modal
        open={!!sharing}
        onClose={() => setSharing(null)}
        title="Share invite link"
        subtitle={sharing ? `For ${sharing.client.full_name}` : undefined}
        size="sm"
      >
        {invite ? (
          <div className="space-y-3">
            <ShareLinkButtons {...inviteShare(invite)} sms={invite.expected_phone || true} preview />
            <p className="text-2xs text-center text-[var(--color-ink-subtle)]">
              Works once · expires {formatDay(invite.expires_at)}
            </p>
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-[var(--color-ink-muted)]">Getting the link…</p>
        )}
      </Modal>

      <Modal
        open={!!renewing}
        onClose={() => !busy && setRenewing(null)}
        title="New invite link"
        subtitle="Check the name and phone. The old link stops working."
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRenewing(null)} disabled={busy}>
              Cancel
            </Button>
            <Button
              icon={ArrowsClockwise}
              loading={busy}
              disabled={!renewing || !inviteReady(renewing.value)}
              onClick={submitRenew}
            >
              Make new link
            </Button>
          </div>
        }
      >
        {renewing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitRenew();
            }}
          >
            <ClientInviteFields
              value={renewing.value}
              onChange={(value) => setRenewing((r) => (r ? { ...r, value } : r))}
              autoFocus
            />
          </form>
        )}
      </Modal>
    </>
  );

  return { actionsFor, open, openShare, openRenew, remove, windows };
}
