// src/components/public-docs/PublicInvoiceHeader.tsx
"use client";

import { FileText, MapPin, Phone, Envelope as Mail } from "@phosphor-icons/react/ssr";
import { brand } from "@/lib/brand";

interface InvoiceLike {
  doc_type?: string;
  invoice_number?: string;
  tenant_name?: string | null;
  tenant_logo_url?: string | null;
  tenant_address?: string | null;
  tenant_phone?: string | null;
  tenant_email?: string | null;
  [key: string]: any;
}

interface Props {
  invoice: InvoiceLike;
}

export default function PublicInvoiceHeader({ invoice }: Props) {
  const isQuotation = invoice.doc_type === "quotation";
  const docLabel = isQuotation ? "Quotation" : "Invoice";

  return (
    <div
      className="flex items-center justify-between gap-4 border-b px-4 py-5 sm:gap-8 sm:px-8 sm:py-7"
      style={{ borderColor: brand.colors.light.surfaceBorder }}
    >
      <div className="min-w-0 flex-1">
        <h1
          className="text-lg font-bold leading-tight tracking-tight sm:text-2xl"
          style={{ color: brand.colors.ink.primary }}
        >
          {invoice.tenant_name || "Rental Company"}
        </h1>

        {invoice.tenant_address && (
          <p className="mt-2 flex items-center gap-1.5 text-xs sm:text-sm" style={{ color: brand.colors.ink.muted }}>
            <MapPin size={14} style={{ color: brand.colors.ink.subtle }} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{invoice.tenant_address}</span>
          </p>
        )}
        <div className="mt-2 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-6">
          {invoice.tenant_phone && (
            <p
              className="flex items-center gap-1.5 text-xs sm:whitespace-nowrap sm:text-sm"
              style={{ color: brand.colors.ink.muted }}
            >
              <Phone size={14} style={{ color: brand.colors.ink.subtle }} className="shrink-0" aria-hidden="true" />
              {invoice.tenant_phone}
            </p>
          )}
          {invoice.tenant_email && (
            <p
              className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm"
              style={{ color: brand.colors.ink.muted }}
            >
              <Mail size={14} style={{ color: brand.colors.ink.subtle }} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{invoice.tenant_email}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end">
        <div className="flex h-20 w-32 items-center justify-end sm:h-32 sm:w-52">
          {invoice.tenant_logo_url ? (
            <img
              src={invoice.tenant_logo_url}
              alt={`${invoice.tenant_name || "Company"} Logo`}
              className="h-full w-full object-contain"
            />
          ) : (
            <FileText size={42} style={{ color: brand.colors.primary }} aria-hidden="true" />
          )}
        </div>
        {isQuotation && (
          <div className="mt-2 text-right">
            <p
              className="text-xl font-bold uppercase leading-tight tracking-[0.14em] sm:text-2xl"
              style={{ color: brand.colors.ink.primary }}
            >
              {docLabel}
            </p>
            {invoice.invoice_number && (
              <p className="mt-1 text-xs font-mono" style={{ color: brand.colors.ink.muted }}>
                {invoice.invoice_number}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
