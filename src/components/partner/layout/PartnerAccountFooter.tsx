// src/components/partner/layout/PartnerAccountFooter.tsx
"use client";

import { SignOut } from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";

export default function PartnerAccountFooter() {
  const { partner, logout } = usePartnerAuth();

  return (
    <div className="p-4 border-t border-surface-border">
      <div className="flex items-center gap-3 mb-4 px-2">
        <Avatar name={partner?.full_name} src={partner?.avatar_url} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-ink-primary truncate">{partner?.full_name ?? "Partner"}</p>
          <p className="text-xs text-ink-muted truncate">{partner?.email}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => void logout()}
        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-danger hover:bg-danger-bg transition-colors"
      >
        <SignOut size={18} weight="bold" aria-hidden="true" />
        Sign Out
      </button>
    </div>
  );
}
