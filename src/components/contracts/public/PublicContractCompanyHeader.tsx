// src/components/contracts/public/PublicContractCompanyHeader.tsx
"use client";

import { Envelope as Mail, FileText, Phone } from "@phosphor-icons/react/ssr";
import { brand } from "@/lib/brand";
import type { TenantProfile } from "@/lib/types";

interface Props {
  tenant: TenantProfile;
}

export default function PublicContractCompanyHeader({ tenant }: Props) {
  return (
    // Letterhead lives inside the document card with a bottom rule.
    <div
      className="flex items-center justify-between gap-4 border-b px-4 py-5 sm:gap-8 sm:px-8 sm:py-7"
      style={{ borderColor: brand.colors.light.surfaceBorder }}
    >
      <div className="min-w-0 flex-1">
        <h1
          className="text-lg font-bold leading-tight tracking-tight sm:text-2xl"
          style={{ color: brand.colors.ink.primary }}
        >
          {tenant.company_name}
        </h1>

        <div className="mt-3 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-6">
          {tenant.phone && (
            <p className="flex items-center gap-1.5 text-xs sm:whitespace-nowrap sm:text-sm" style={{ color: brand.colors.ink.muted }}>
              <Phone size={14} style={{ color: brand.colors.ink.subtle }} className="shrink-0" aria-hidden="true" />
              {tenant.phone}
            </p>
          )}
          {tenant.email && (
            <p className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm" style={{ color: brand.colors.ink.muted }}>
              <Mail size={14} style={{ color: brand.colors.ink.subtle }} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{tenant.email}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex h-20 w-32 shrink-0 items-center justify-end sm:h-32 sm:w-52">
        {tenant.logo_url ? (
          <img
            src={tenant.logo_url}
            alt={`${tenant.company_name} Logo`}
            className="h-full w-full object-contain"
          />
        ) : (
          <FileText size={42} style={{ color: brand.colors.primary }} aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
