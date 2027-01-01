// src/components/agency-partners/shared/InviteLinkPanel.tsx
// Lets the agency also send a partner's setup link by WhatsApp, SMS or Copy link
// (the link itself is never shown: ui/ShareLinkButtons).
// Only ever shown for partners who haven't set up their account.
"use client";

import FormAlert from "@/components/auth/FormAlert";
import ShareLinkButtons from "@/components/ui/ShareLinkButtons";

export default function InviteLinkPanel({ name, email, link }: { name: string; email: string; link: string }) {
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
        <ShareLinkButtons
          url={link}
          text={`Hi ${name}, here is your link to set up your partner account:`}
          note="It works once and expires in 7 days."
          sms
        />
        <p className="mt-2 text-xs text-ink-subtle">
          Anyone with this link can set up the account, so send it only to {name}.
        </p>
      </div>
    </div>
  );
}
