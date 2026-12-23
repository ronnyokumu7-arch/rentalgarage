// src/components/agency-partners/shared/InviteLinkPanel.tsx
// Shows a partner's setup link so the agency can also send it by WhatsApp/SMS.
// Only ever shown for partners who haven't set up their account.
"use client";

import { Check, Copy, Link as LinkIcon } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";

export default function InviteLinkPanel({ name, email, link }: { name: string; email: string; link: string }) {
  const { copied, copy } = useCopyToClipboard();
  return (
    <div className="space-y-4">
      <FormAlert tone="success">
        We&apos;ve emailed the invite to <span className="font-semibold">{email}</span>. It works once and expires in 7
        days.
      </FormAlert>
      <div>
        <p className="text-2xs font-semibold uppercase tracking-wider text-ink-muted mb-1.5">
          Or share {name}&apos;s setup link yourself
        </p>
        <div className="flex items-stretch gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-ui border border-surface-border bg-surface-sunken px-3 py-2.5">
            <LinkIcon size={16} className="shrink-0 text-ink-faint" aria-hidden="true" />
            <span className="truncate text-sm text-ink-secondary" title={link}>
              {link}
            </span>
          </div>
          <button
            type="button"
            onClick={() => copy(link)}
            className="btn-outline shrink-0 rounded-ui px-3 text-sm font-semibold flex items-center gap-1.5"
          >
            {copied ? <Check size={16} weight="bold" aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-ink-subtle">
          Anyone with this link can set up the account, so send it only to {name}.
        </p>
      </div>
    </div>
  );
}
