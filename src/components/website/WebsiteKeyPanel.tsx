// src/components/website/WebsiteKeyPanel.tsx
// Website → Connect: the secret key that lets the agency's own website show
// its cars and send requests here. Shown once when made; admins only.
"use client";

import { useState } from "react";
import { Copy, Key, LockKey, Plugs, PlugsConnected, Power, ShieldCheck } from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Modal from "@/components/ui/Modal";
import SkeletonCard from "@/components/ui/SkeletonCard";
import StatusBadge from "@/components/ui/StatusBadge";
import toast from "@/lib/notifications";
import type { WebsiteKey } from "@/lib/api/agencyWebsite";
import { useWebsiteKeys } from "@/hooks/website/useWebsiteKeys";

const date = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function lastUsed(key: WebsiteKey): string {
  if (!key.last_used_at) return "Not used yet";
  const minutes = Math.round((Date.now() - +new Date(key.last_used_at)) / 60_000);
  if (minutes < 60) return "Used in the last hour";
  if (minutes < 60 * 24) return `Used ${Math.round(minutes / 60)} h ago`;
  return `Last used ${date(key.last_used_at)}`;
}

export default function WebsiteKeyPanel({ isAdmin }: { isAdmin: boolean }) {
  const { keys, loading, busy, freshKey, clearFreshKey, create, revoke } = useWebsiteKeys(isAdmin);
  const [turningOff, setTurningOff] = useState<WebsiteKey | null>(null);
  const live = keys.filter((k) => !k.revoked_at);
  const old = keys.filter((k) => k.revoked_at);

  if (!isAdmin) {
    return (
      <EmptyState
        icon={LockKey}
        title="Admins only"
        description="An agency admin connects the website. You can still see website requests and which cars are on it."
      />
    );
  }

  if (loading) return <SkeletonCard />;

  const copy = async () => {
    if (!freshKey) return;
    try {
      await navigator.clipboard.writeText(freshKey);
      toast.success("Key copied.");
    } catch {
      toast.error("Couldn't copy. Select the key and copy it by hand.");
    }
  };

  return (
    <section className="space-y-5">
      <div className="rounded-ui border border-surface-border bg-surface p-4 sm:p-5 space-y-3">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-ui border ${
              live.length
                ? "border-success-border bg-success-bg text-success-text"
                : "border-surface-border bg-surface-sunken text-ink-muted"
            }`}
          >
            {live.length ? <PlugsConnected size={20} aria-hidden="true" /> : <Plugs size={20} aria-hidden="true" />}
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-ink-primary">
              {live.length ? "Your website is connected" : "Connect your website"}
            </h3>
            <p className="text-sm text-ink-muted max-w-2xl">
              Your website uses a secret key to show your cars, check which are free and send requests here. It only
              ever sees cars you list, never plates, clients or anything else, and only your agency&apos;s.
            </p>
          </div>
        </div>
        {live.length === 0 && (
          <div className="flex justify-end">
            <Button icon={Key} loading={busy} onClick={() => void create("Website")}>
              Make website key
            </Button>
          </div>
        )}
      </div>

      {live.length > 0 && (
        <ul className="divide-y divide-surface-border rounded-ui border border-surface-border bg-surface">
          {live.map((key) => (
            <li key={key.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <Key size={18} className="text-ink-subtle" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-mono text-sm font-semibold text-ink-primary">{key.key_prefix}…</p>
                <p className="text-sm text-ink-muted">
                  Made {date(key.created_at)} · {lastUsed(key)}
                </p>
              </div>
              <StatusBadge label="On" tone="success" icon={ShieldCheck} />
              <Button variant="ghost" size="sm" icon={Power} disabled={busy} onClick={() => setTurningOff(key)}>
                Turn off
              </Button>
            </li>
          ))}
        </ul>
      )}

      {old.length > 0 && (
        <p className="text-xs text-ink-subtle">
          {old.length} old {old.length === 1 ? "key is" : "keys are"} turned off and no longer work.
        </p>
      )}

      {/* The full key: this once only. */}
      <Modal
        open={!!freshKey}
        onClose={clearFreshKey}
        size="sm"
        title="Your website key"
        subtitle="Copy it now: for your safety it can't be shown again. If it's lost, turn it off and make a new one."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={clearFreshKey}>
              Done
            </Button>
            <Button icon={Copy} onClick={copy}>
              Copy key
            </Button>
          </div>
        }
      >
        <p className="break-all rounded-ui border border-surface-border bg-surface-sunken p-3 font-mono text-sm text-ink-primary select-all">
          {freshKey}
        </p>
        <p className="mt-3 text-sm text-ink-muted">
          Give it to whoever runs your website, to save in its settings. Never put it in a page, an email or a chat.
        </p>
      </Modal>

      <Modal
        open={!!turningOff}
        onClose={() => setTurningOff(null)}
        closeDisabled={busy}
        size="sm"
        title="Turn this key off?"
        subtitle="A website using it stops showing your cars straight away. You can make a new key afterwards."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTurningOff(null)} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant="danger"
              icon={Power}
              loading={busy}
              onClick={async () => {
                if (turningOff && (await revoke(turningOff.id))) setTurningOff(null);
              }}
            >
              Turn off
            </Button>
          </div>
        }
      >
        <span className="sr-only">Confirm turning the key off</span>
      </Modal>
    </section>
  );
}
