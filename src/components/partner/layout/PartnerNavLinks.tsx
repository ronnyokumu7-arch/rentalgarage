// src/components/partner/layout/PartnerNavLinks.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PARTNER_NAV, isPartnerNavActive } from "@/components/partner/layout/partnerNav";

export default function PartnerNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 p-4 space-y-1 overflow-y-auto" aria-label="Partner portal">
      {PARTNER_NAV.map(({ href, label, icon: NavIcon }) => {
        const active = isPartnerNavActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
              active
                ? "bg-primary-muted text-primary"
                : "text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
            }`}
          >
            <NavIcon size={20} weight={active ? "fill" : "regular"} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
