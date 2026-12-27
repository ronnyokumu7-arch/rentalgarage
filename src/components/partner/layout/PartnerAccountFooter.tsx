// src/components/partner/layout/PartnerAccountFooter.tsx
// Who's signed in, the day/night switch, and sign out (quiet until hovered, as in the agency portal).
"use client";

import { SignOut } from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import PersonName from "@/components/ui/PersonName";

export default function PartnerAccountFooter() {
  const { partner, logout } = usePartnerAuth();

  return (
    <div className="space-y-3 border-t border-surface-border p-4">
      <div className="flex items-center gap-3 px-2">
        <Avatar name={partner?.full_name} src={partner?.avatar_url} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink-primary">
            <PersonName name={partner?.full_name} fallback="Partner" />
          </p>
          <p className="truncate text-xs text-ink-muted">{partner?.email}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <button
          type="button"
          onClick={() => void logout()}
          className="group/logout relative flex h-10 flex-1 items-center justify-center gap-2 rounded-ui text-sm font-medium text-ink-subtle transition-all duration-300 hover:bg-danger-bg hover:text-danger"
        >
          <SignOut
            size={18}
            aria-hidden="true"
            className="transition-transform duration-300 group-hover/logout:translate-x-0.5"
          />
          Sign out
          <span
            aria-hidden="true"
            className="absolute inset-x-3 bottom-0 h-0.5 scale-x-0 rounded-full bg-danger transition-transform duration-300 group-hover/logout:scale-x-100"
          />
        </button>
      </div>
    </div>
  );
}
