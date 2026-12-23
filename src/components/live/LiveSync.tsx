// src/components/live/LiveSync.tsx
// Keeps every screen in step with the server. Listens to the live change
// stream for this viewer and quietly re-reads whatever the change touches.
// Renders nothing.
"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { env } from "@/lib/env";
import { getStoredToken, refreshStaffSession } from "@/lib/api-client";
import { getPartnerAccessToken } from "@/lib/partner/session";
import { refreshPartnerSession } from "@/lib/partner/api-client";
import { openLiveStream } from "@/lib/live/stream";
import { applyLiveChanges } from "@/lib/live/tags";
import { emitLiveChange, setLiveConnected } from "@/lib/live/status";

type SignedIn = {
  audience: "staff" | "client" | "partner";
  /** Who is signed in (their id). Null while signing in: nothing is opened. A new value reconnects. */
  sessionKey: string | number | null;
};
type SharedLink = { document: "contract" | "invoice" | "quotation"; token: string };
export type LiveSyncProps = SignedIn | SharedLink;

/** A tab hidden this long stops listening; it catches up when shown again. */
const HIDDEN_GRACE_MS = 5 * 60_000;

type Source = Pick<Parameters<typeof openLiveStream>[0], "url" | "getToken" | "renewToken">;

function sourceFor(props: LiveSyncProps): Source | null {
  const base = env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");
  if ("document" in props) {
    if (!props.token) return null;
    return {
      url: `${base}/live/public/${props.document}/${encodeURIComponent(props.token)}`,
      getToken: () => null,
    };
  }
  if (props.audience === "partner") {
    return {
      url: `${base}/live/partner`,
      getToken: getPartnerAccessToken,
      renewToken: async (used) => {
        if (getPartnerAccessToken() !== used) return true;
        return Boolean(await refreshPartnerSession());
      },
    };
  }
  if (props.audience === "client") {
    // Client sessions can't be renewed; the portal sends them to sign in.
    return { url: `${base}/live/client`, getToken: () => getStoredToken("client") };
  }
  return {
    url: `${base}/live/staff`,
    getToken: () => getStoredToken("staff"),
    renewToken: async (used) => {
      if (getStoredToken("staff") !== used) return true;
      return Boolean(await refreshStaffSession());
    },
  };
}

export default function LiveSync(props: LiveSyncProps) {
  const qc = useQueryClient();
  const audience = "audience" in props ? props.audience : null;
  const documentKind = "document" in props ? props.document : null;
  const documentToken = "document" in props ? props.token : null;
  const sessionKey = "sessionKey" in props ? props.sessionKey : null;

  useEffect(() => {
    if (!documentKind && sessionKey === null) return;
    const source = sourceFor(
      documentKind
        ? { document: documentKind, token: documentToken ?? "" }
        : { audience: audience ?? "staff", sessionKey }
    );
    if (!source) return;

    let close: (() => void) | null = null;
    let heardBefore = false;
    let hiddenTimer: ReturnType<typeof setTimeout> | undefined;

    const catchUp = () => {
      applyLiveChanges(qc, null);
      emitLiveChange(null);
    };

    const open = () => {
      if (close) return;
      close = openLiveStream({
        ...source,
        onConnectedChange: setLiveConnected,
        onMessage: (message) => {
          if (message.type === "ready") {
            // Anything saved while we weren't listening is fetched now.
            if (heardBefore) catchUp();
            heardBefore = true;
          } else if (message.type === "resync") {
            catchUp();
          } else if (message.type === "changes") {
            applyLiveChanges(qc, message.changes);
            emitLiveChange(Array.from(new Set(message.changes.map((c) => c.k))));
          }
        },
      });
    };

    const shut = () => {
      close?.();
      close = null;
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenTimer = setTimeout(shut, HIDDEN_GRACE_MS);
      } else {
        if (hiddenTimer) clearTimeout(hiddenTimer);
        open();
      }
    };

    open();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      if (hiddenTimer) clearTimeout(hiddenTimer);
      shut();
    };
  }, [qc, audience, documentKind, documentToken, sessionKey]);

  return null;
}
