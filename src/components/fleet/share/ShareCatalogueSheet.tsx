// src/components/fleet/share/ShareCatalogueSheet.tsx
// "Share your catalogue": one link to every car the agency can share, like a
// WhatsApp Business catalogue. Each car keeps its own "Show prices" choice.
"use client";

import { useState } from "react";
import { Copy, ShareNetwork, WhatsappLogo } from "@phosphor-icons/react/ssr";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import { useCatalogueLink } from "@/hooks/fleet/useCatalogueLink";
import { catalogueUrl } from "@/lib/api/carShare";
import toast from "@/lib/notifications";

export default function ShareCatalogueSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <BottomSheet open={open} onClose={onClose} label="Share your catalogue">
      {open && <CatalogueBody />}
    </BottomSheet>
  );
}

function CatalogueBody() {
  const { link, loading, busy, renew } = useCatalogueLink(true);
  const [confirmNew, setConfirmNew] = useState(false);
  const url = link ? catalogueUrl(link.code) : "";
  const text = "Our cars for hire";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Press and hold the link to copy it.");
    }
  };

  const shareMenu = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: text, text, url });
    } catch {
      // Closing the share menu is not an error.
    }
  };

  return (
    <div className="pb-2">
      <p className="font-display text-lg font-bold text-ink-primary">Share your catalogue</p>
      <p className="text-sm text-ink-muted">
        One link to all your cars, with their photos and prices. Never the plates or the owners.
      </p>

      <div className="mt-4 rounded-ui border border-surface-border bg-surface-sunken px-3.5 py-3">
        <p className="font-display text-2xl font-bold text-ink-primary">
          {loading || !link ? "…" : `${link.cars} ${link.cars === 1 ? "car" : "cars"}`}
        </p>
        <p className="text-sm text-ink-secondary">
          Every active, insured car. A car set to &ldquo;Price on request&rdquo; shows that here too.
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-ui border border-surface-border bg-surface px-3 py-2">
        <p className="min-w-0 flex-1 truncate font-mono text-xs text-ink-secondary">
          {loading ? "Making the link…" : url}
        </p>
        <button
          type="button"
          onClick={copy}
          disabled={!link}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary disabled:opacity-40"
        >
          <Copy size={14} aria-hidden="true" />
          Copy
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={link ? `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}` : undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!link}
          className={`btn-neutral inline-flex h-11 items-center justify-center gap-2 rounded-ui text-sm font-semibold ${link ? "" : "pointer-events-none opacity-50"}`}
        >
          <WhatsappLogo size={20} weight="fill" className="text-whatsapp" aria-hidden="true" />
          WhatsApp
        </a>
        <Button className="h-11" icon={ShareNetwork} disabled={!link} onClick={shareMenu}>
          Share…
        </Button>
      </div>

      <div className="mt-4 border-t border-surface-border pt-3 text-center">
        {confirmNew ? (
          <div className="space-y-2">
            <p className="text-sm text-ink-secondary">The old link will stop working for everyone who has it.</p>
            <div className="flex justify-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => setConfirmNew(false)}>
                Keep this link
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={busy}
                onClick={async () => {
                  await renew();
                  setConfirmNew(false);
                }}
              >
                Make a new link
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={!link}
            onClick={() => setConfirmNew(true)}
            className="text-xs font-semibold text-ink-muted hover:text-ink-primary disabled:opacity-40"
          >
            Make a new link
          </button>
        )}
      </div>
    </div>
  );
}
