// src/components/fleet/share/ShareCarSheet.tsx
// "Share this car": the car's public link, like a WhatsApp catalogue item.
// Send it on WhatsApp or through the phone's share menu, copy it, choose
// whether the page shows prices, or make a new link (the old one stops working).
// The page never shows the plate, the owner or past clients.
"use client";

import { useState } from "react";
import { Copy, ShareNetwork, WhatsappLogo } from "@phosphor-icons/react/ssr";
import BottomSheet from "@/components/ui/BottomSheet";
import Button from "@/components/ui/Button";
import SecureImage from "@/components/ui/SecureImage";
import ToggleSwitch from "@/components/forms/ToggleSwitch";
import { useCarShareLink } from "@/hooks/fleet/useCarShareLink";
import { shareUrl } from "@/lib/api/carShare";
import { isSet, shillings } from "@/lib/fleet/profile-sheet";
import toast from "@/lib/notifications";
import type { Vehicle } from "@/lib/types";

interface ShareCarSheetProps {
  /** The car to share; null closes the sheet. */
  vehicle: Vehicle | null;
  /** The cover photo's stored address, for the preview. */
  coverUrl?: string | null;
  onClose: () => void;
}

export default function ShareCarSheet({ vehicle, coverUrl, onClose }: ShareCarSheetProps) {
  return (
    <BottomSheet open={vehicle !== null} onClose={onClose} label="Share this car">
      {vehicle && <ShareBody key={vehicle.id} vehicle={vehicle} coverUrl={coverUrl} />}
    </BottomSheet>
  );
}

function ShareBody({ vehicle, coverUrl }: { vehicle: Vehicle; coverUrl?: string | null }) {
  const { link, blocked, loading, busy, setHidePrice, renew } = useCarShareLink(vehicle.id);
  const [confirmNew, setConfirmNew] = useState(false);
  const name = `${vehicle.make} ${vehicle.model}`;
  const url = link ? shareUrl(link.code) : "";
  const text = `${name} ${vehicle.year}${!link?.hide_price && isSet(vehicle.daily_rate) ? ` · KES ${shillings(vehicle.daily_rate)} a day` : ""}`;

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
      <p className="font-display text-lg font-bold text-ink-primary">Share this car</p>
      <p className="text-sm text-ink-muted">
        Anyone with the link sees the photos, the car and its price. Never the plate or the owner.
      </p>

      <div className="mt-4 flex gap-3 rounded-ui border border-surface-border bg-surface-sunken p-2.5">
        <div className="h-16 w-24 shrink-0 overflow-hidden rounded-ui bg-surface-hover">
          {coverUrl && <SecureImage src={coverUrl} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="min-w-0 self-center">
          <p className="truncate text-sm font-bold text-ink-primary">
            {name} <span className="font-semibold text-ink-muted">{vehicle.year}</span>
          </p>
          <p className="text-sm text-ink-secondary">
            {link?.hide_price || !isSet(vehicle.daily_rate)
              ? "Price on request"
              : `KES ${shillings(vehicle.daily_rate)} a day`}
          </p>
        </div>
      </div>

      {blocked ? (
        <p role="alert" className="mt-4 rounded-ui bg-warning-bg px-3 py-2.5 text-sm font-medium text-warning-text">
          {blocked}
        </p>
      ) : (
        <>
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

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-surface-border pt-4">
            <div>
              <p className="text-sm font-semibold text-ink-primary">Show prices</p>
              <p className="text-xs text-ink-muted">Off: the page says &ldquo;Price on request&rdquo;.</p>
            </div>
            <ToggleSwitch
              label="Show prices"
              checked={!link?.hide_price}
              disabled={!link || busy}
              onChange={(on) => setHidePrice(!on)}
            />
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
        </>
      )}
    </div>
  );
}
