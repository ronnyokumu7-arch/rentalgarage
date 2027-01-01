// src/components/ui/ShareLinkButtons.tsx
// The standard way to hand out a link in the app: the link itself is never
// shown. WhatsApp, "Copy link" (turns into "Copied" for a moment) and, where
// the device has one (phones), "Share…" for the device's own share menu.
// `preview` adds a small "Preview" link that opens the page as the client
// will see it.
//   <ShareLinkButtons url={url} text="Toyota Prado 2021 · KES 14,500 a day" preview />
"use client";

import { ArrowSquareOut, Check, Copy, ShareNetwork, WhatsappLogo } from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import toast from "@/lib/notifications";

interface ShareLinkButtonsProps {
  /** The link; empty while it is being made (the buttons wait). */
  url: string;
  /** The words sent with the link. */
  text: string;
  /** Show the WhatsApp button (default on). */
  whatsapp?: boolean;
  /** Show "Preview", which opens the link in a new tab. */
  preview?: boolean;
  className?: string;
}

export default function ShareLinkButtons({
  url,
  text,
  whatsapp = true,
  preview,
  className = "",
}: ShareLinkButtonsProps) {
  const { copied, copy } = useCopyToClipboard();
  const ready = url !== "";
  const hasShareMenu = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copyLink = async () => {
    if (!(await copy(url))) toast.error("Couldn't copy the link. Try again.");
  };

  const shareMenu = async () => {
    try {
      await navigator.share({ title: text, text, url });
    } catch {
      // Closing the share menu is not an error.
    }
  };

  const copyButton = (
    <Button
      // Alone on its row when it is the only button.
      className={`h-11 ${!whatsapp && !hasShareMenu ? "col-span-2" : ""}`}
      variant="secondary"
      icon={copied ? Check : Copy}
      disabled={!ready}
      onClick={copyLink}
    >
      {copied ? "Copied" : "Copy link"}
    </Button>
  );

  return (
    <div className={className}>
      <div className="grid grid-cols-2 gap-2">
        {whatsapp && (
          <a
            href={ready ? `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}` : undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!ready}
            // With a share menu there are three buttons: WhatsApp gets its own row.
            className={`btn-neutral inline-flex h-11 items-center justify-center gap-2 rounded-ui text-sm font-semibold ${hasShareMenu ? "col-span-2" : ""} ${ready ? "" : "pointer-events-none opacity-50"}`}
          >
            <WhatsappLogo size={20} weight="fill" className="text-whatsapp" aria-hidden="true" />
            WhatsApp
          </a>
        )}
        {copyButton}
        {hasShareMenu && (
          <Button className="h-11" variant="secondary" icon={ShareNetwork} disabled={!ready} onClick={shareMenu}>
            Share…
          </Button>
        )}
      </div>

      {preview && (
        <div className="mt-3 text-center">
          <a
            href={ready ? url : undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!ready}
            className={`inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline ${ready ? "" : "pointer-events-none opacity-40"}`}
          >
            Preview
            <ArrowSquareOut size={13} aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
