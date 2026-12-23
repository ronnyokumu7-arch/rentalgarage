// src/components/my-profile/ChecklistCard.tsx
// A ticked checklist with "fix it" links, behind a profile's score ring
// (e.g. a car's "Road-ready", a client's "Ready to rent").
import type { Icon } from "@phosphor-icons/react";
import { CheckCircle, WarningCircle } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import type { ProtectionItem } from "@/hooks/my-profile/useAccountProtection";

interface Props {
  id: string;
  icon: Icon;
  title: string;
  description: string;
  items: ProtectionItem[];
}

export default function ChecklistCard({ id, icon, title, description, items }: Props) {
  return (
    <div id={id} className="scroll-mt-24">
      <PortalCard icon={icon} title={title} description={description}>
        <ul className="space-y-4">
          {items.map((item) => {
            const ItemIcon = item.done ? CheckCircle : WarningCircle;
            return (
              <li key={item.key} className="flex gap-3">
                <ItemIcon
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
