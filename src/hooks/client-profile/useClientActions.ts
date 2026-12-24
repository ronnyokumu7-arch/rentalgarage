// src/hooks/client-profile/useClientActions.ts
// What the agency can do to a client from their page: invite to the portal, suspend, reactivate, archive.
// The API shows its own success and error messages for these.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { clientsApi } from "@/lib/api/clients";
import type { Client } from "@/lib/types";

export type ClientConfirm = "suspend" | "archive" | "invite" | null;

export function useClientActions(client: Client | null, onChanged: () => void) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<ClientConfirm>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  const attempt = async (work: (id: number) => Promise<void>) => {
    if (busy || !client) return;
    setBusy(true);
    try {
      await work(client.id);
    } catch {
      // the API client already showed the error
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    confirming,
    inviteLink,
    confirm: (step: ClientConfirm) => {
      setInviteLink(null);
      setConfirming(step);
    },
    invite: () =>
      attempt(async (id) => {
        // Emailed to the client; needs their email on file (the API explains if it's missing).
        const res = await clientsApi.inviteToPortal({ client_id: id, channel: "email" });
        setInviteLink(res.setup_url);
        setConfirming("invite");
      }),
    suspend: (reason: string) =>
      attempt(async (id) => {
        await clientsApi.suspend(id, reason.trim() || undefined);
        setConfirming(null);
        onChanged();
      }),
    reactivate: () =>
      attempt(async (id) => {
        await clientsApi.reactivate(id);
        onChanged();
      }),
    archive: () =>
      attempt(async (id) => {
        await clientsApi.archive(id);
        router.push("/dashboard/clients");
      }),
  };
}

export type ClientActions = ReturnType<typeof useClientActions>;
