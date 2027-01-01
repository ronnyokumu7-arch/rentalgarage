// src/components/fleet/share/ShareCatalogueSheet.tsx
// "Share your catalogue": one link to every car the agency can share, like a
// WhatsApp Business catalogue. Each car keeps its own "Show prices" choice.
// A bottom sheet on a phone, a centred window on a computer (`desktop`).
"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import ShareLinkButtons from "@/components/ui/ShareLinkButtons";
import { useCatalogueLink } from "@/hooks/fleet/useCatalogueLink";
import { catalogueUrl } from "@/lib/api/carShare";
import SharePanel from "./SharePanel";

interface ShareCatalogueSheetProps {
  open: boolean;
  onClose: () => void;
  /** A centred window (computer) rather than a bottom sheet (phone). */
  desktop?: boolean;
}

export default function ShareCatalogueSheet({ open, onClose, desktop }: ShareCatalogueSheetProps) {
  return (
    <SharePanel
      open={open}
      onClose={onClose}
      desktop={desktop}
      title="Share your catalogue"
      intro="One link to all your cars, with their photos and prices. Never the plates or the owners."
    >
      <CatalogueBody />
    </SharePanel>
  );
}

function CatalogueBody() {
  const { link, loading, busy, renew } = useCatalogueLink(true);
  const [confirmNew, setConfirmNew] = useState(false);
  const url = link ? catalogueUrl(link.code) : "";
  const text = "Our cars for hire";

  return (
    <div>
      <div className="mt-4 rounded-ui border border-surface-border bg-surface-sunken px-3.5 py-3">
        <p className="font-display text-2xl font-bold text-ink-primary">
          {loading || !link ? "…" : `${link.cars} ${link.cars === 1 ? "car" : "cars"}`}
        </p>
        <p className="text-sm text-ink-secondary">
          Every active, insured car. A car set to &ldquo;Price on request&rdquo; shows that here too.
        </p>
      </div>

      <ShareLinkButtons className="mt-4" url={url} text={text} preview />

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
