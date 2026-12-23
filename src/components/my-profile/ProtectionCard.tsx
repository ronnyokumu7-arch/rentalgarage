// src/components/my-profile/ProtectionCard.tsx
// The protection checklist behind the ring in the profile header.
import { CheckCircle, ShieldCheck, WarningCircle } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import type { AccountProtection } from "@/hooks/my-profile/useAccountProtection";

export default function ProtectionCard({
  protection,
  description = "What keeps your account safe, at a glance.",
}: {
  protection: AccountProtection;
  description?: string;
}) {
  return (
    <div id="protection" className="scroll-mt-24">
      <PortalCard icon={ShieldCheck} title="Account protection" description={description}>
        <ul className="space-y-4">
          {protection.items.map((item) => {
            const Icon = item.done ? CheckCircle : WarningCircle;
            return (
              <li key={item.key} className="flex gap-3">
                <Icon
                  size={22}
                  weight="fill"
                  aria-hidden="true"
                  className={`mt-0.5 shrink-0 ${item.done ? "text-success" : "text-warning"}`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink-primary">{item.label}</p>
                  <p className="mt-0.5 text-sm text-ink-muted">{item.detail}</p>
                  {!item.done && item.fixHref && (
                    <a
                      href={item.fixHref}
                      className="mt-1 inline-block text-xs font-semibold text-primary hover:underline"
                    >
                      {item.fixLabel}
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </PortalCard>
    </div>
  );
}
