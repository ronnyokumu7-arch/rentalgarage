// src/components/ui/ShareLinkButtons.tsx
// The standard way to hand out a link in the app: the link itself is never
// shown. WhatsApp, optional SMS and Email, "Copy link" (turns into "Copied" for
// a moment) and, where the device has one (phones), "Share…" for the device's
// own share menu. `preview` opens the page as the person will see it.
//
//   <ShareLinkButtons url={url} text="Toyota Prado 2021 · KES 14,500 a day" preview />
//   <ShareLinkButtons url={url} text="Complete your onboarding here:" note="Expires 08/01/2027." sms email={{ subject: "…" }} />
//   <ShareLinkButtons size="sm" url={url} text="…" trailing={<RevokeButton />} />   (one row, for lists)
//
// The message sent is `text`, the link, then `note`.
"use client";

import type { ReactNode } from "react";
import {
  ArrowSquareOut,
  ChatText,
  Check,
  Copy,
  EnvelopeSimple,
  ShareNetwork,
  WhatsappLogo,
} from "@phosphor-icons/react/ssr";
import { buttonClass } from "@/components/ui/Button";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import toast from "@/lib/notifications";

interface ShareLinkButtonsProps {
  /** The link; empty while it is being made (the buttons wait). */
  url: string;
  /** The words before the link in the message. */
  text: string;
  /** Words after the link, e.g. when it expires. */
  note?: string;
  /** Show the WhatsApp button (default on). */
  whatsapp?: boolean;
  /** Show an SMS button; a phone number fills in who it goes to. */
  sms?: boolean | string;
  /** Show an Email button with this subject (and optional address). */
  email?: { subject: string; to?: string };
  /** Show "Preview", which opens the link in a new tab. */
  preview?: boolean;
  /** "sm": one compact row, for lists. */
  size?: "md" | "sm";
  /** "sm" only: an extra button at the end of the row (e.g. Revoke). */
  trailing?: ReactNode;
  className?: string;
}

interface Action {
  key: string;
  label: string;
  icon: ReactNode;
  href?: string;
  newTab?: boolean;
  onClick?: () => void;
}

export default function ShareLinkButtons({
  url,
  text,
  note,
  whatsapp = true,
  sms,
  email,
  preview,
  size = "md",
  trailing,
  className = "",
}: ShareLinkButtonsProps) {
  const { copied, copy } = useCopyToClipboard();
  const ready = url !== "";
  const hasShareMenu = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const message = [text, url, note].filter(Boolean).join("\n");
  const iconSize = size === "sm" ? 15 : 18;

  const copyLink = async () => {
    if (!(await copy(url))) toast.error("Couldn't copy the link. Try again.");
  };

  const shareMenu = async () => {
    try {
      await navigator.share({ title: text, text: [text, note].filter(Boolean).join(" "), url });
    } catch {
      // Closing the share menu is not an error.
    }
  };

  const actions: Action[] = [];
  if (whatsapp) {
    actions.push({
      key: "whatsapp",
      label: "WhatsApp",
      icon: <WhatsappLogo size={iconSize + 2} weight="fill" className="text-whatsapp" aria-hidden="true" />,
      href: `https://wa.me/?text=${encodeURIComponent(message)}`,
      newTab: true,
    });
  }
  if (sms) {
    const to = typeof sms === "string" ? sms.replace(/\s+/g, "") : "";
    actions.push({
      key: "sms",
      label: "SMS",
      icon: <ChatText size={iconSize} aria-hidden="true" />,
      href: `sms:${to}?body=${encodeURIComponent(message)}`,
    });
  }
  if (email) {
    actions.push({
      key: "email",
      label: "Email",
      icon: <EnvelopeSimple size={iconSize} aria-hidden="true" />,
      href: `mailto:${email.to ?? ""}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(message)}`,
    });
  }
  actions.push({
    key: "copy",
    label: copied ? "Copied" : "Copy link",
    icon: copied ? <Check size={iconSize} aria-hidden="true" /> : <Copy size={iconSize} aria-hidden="true" />,
    onClick: copyLink,
  });
  if (hasShareMenu) {
    actions.push({
      key: "share",
      label: "Share…",
      icon: <ShareNetwork size={iconSize} aria-hidden="true" />,
      onClick: shareMenu,
    });
  }

  const look = `${buttonClass({ variant: "secondary", size: size === "sm" ? "sm" : "md" })} ${size === "sm" ? "flex-1" : "h-11"}`;
  // An odd number of buttons in the grid: the first one takes a whole row.
  const place = (i: number) => (size === "md" && i === 0 && actions.length % 2 === 1 ? "col-span-2" : "");
  const waiting = ready ? "" : "pointer-events-none opacity-50";

  const buttons = actions.map((a, i) =>
    a.href ? (
      <a
        key={a.key}
        href={ready ? a.href : undefined}
        target={a.newTab ? "_blank" : undefined}
        rel={a.newTab ? "noopener noreferrer" : undefined}
        aria-disabled={!ready}
        className={`${look} ${place(i)} ${waiting}`}
      >
        {a.icon}
        {a.label}
      </a>
    ) : (
      <button key={a.key} type="button" disabled={!ready} onClick={a.onClick} className={`${look} ${place(i)}`}>
        {a.icon}
        {a.label}
      </button>
    )
  );

  if (size === "sm") {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        {buttons}
        {preview && (
          <a
            href={ready ? url : undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open link"
            title="Open link"
            className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-ui btn-neutral ${waiting}`}
          >
            <ArrowSquareOut size={16} aria-hidden="true" />
          </a>
        )}
        {trailing}
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="grid grid-cols-2 gap-2">{buttons}</div>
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
