// src/components/public-docs/PublicInvoiceDetails.tsx
"use client";

import { User, Car, Calendar, Money as Banknote, UserCircle } from "@phosphor-icons/react/ssr";
import { brand } from "@/lib/brand";
import { percentText } from "@/lib/invoice-price";
import type { PublicInvoiceView } from "@/lib/types";
import { formatDay } from "@/lib/format-date";

interface PublicInvoiceDetailsProps {
  invoice: PublicInvoiceView;
}

export default function PublicInvoiceDetails({ invoice }: PublicInvoiceDetailsProps) {
  const hasDriver = !!invoice?.driver_name;
  const amountDue = Number(invoice.amount_due);
  const discountPercent = Number(invoice.discount_percent || 0);
  const discountAmount = Number(invoice.discount_amount || 0);
  const hasDiscount = discountPercent > 0 && discountAmount > 0;
  // The original price first, whenever the total was changed or has fees in it.
  const lines = invoice.price_lines ?? [];
  const showLines = hasDiscount || lines.length > 1;
  const subtotal = amountDue + (hasDiscount ? discountAmount : 0);
  const formatMoney = (amount: number) =>
    `${invoice.currency_code} ${amount.toLocaleString(undefined, {
      maximumFractionDigits: 2,
    })}`;

  const iconContainerStyle: React.CSSProperties = {
    background: brand.colors.light.surfaceWarm,
    color: brand.colors.ink.muted,
  };

  const iconStyle: React.CSSProperties = {
    color: brand.colors.ink.muted,
  };

  const nameStyle: React.CSSProperties = {
    color: brand.colors.ink.primary,
  };

  const subTextStyle: React.CSSProperties = {
    color: brand.colors.ink.muted,
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8">
      <div className="space-y-2 sm:space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: brand.colors.ink.subtle }}>
          Client Details
        </h3>
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-ui p-2" style={iconContainerStyle}>
            <User size={18} style={iconStyle} aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold" style={nameStyle}>
              {invoice.client_name}
            </p>
            <p className="text-xs" style={subTextStyle}>
              {invoice.client_phone || "Renter"}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2 sm:space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: brand.colors.ink.subtle }}>
          Vehicle Details
        </h3>
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-ui p-2" style={iconContainerStyle}>
            <Car size={18} style={iconStyle} aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold" style={nameStyle}>
              {invoice.vehicle_name || invoice.vehicle_description || "N/A"}
            </p>
            <p className="text-xs" style={subTextStyle}>
              {invoice.vehicle_plate || "Rental Vehicle"}
            </p>
          </div>
        </div>
      </div>

      {hasDriver && (
        <div className="space-y-2 sm:space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: brand.colors.ink.subtle }}>
            Assigned Driver
          </h3>
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-ui p-2" style={iconContainerStyle}>
              <UserCircle size={18} style={iconStyle} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold" style={nameStyle}>
                {invoice.driver_name}
              </p>
              <p className="text-xs" style={subTextStyle}>
                {invoice.driver_phone || "—"}
              </p>
              {invoice.driver_dl_number && (
                <p className="text-xs" style={subTextStyle}>
                  DL {invoice.driver_dl_number}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2 sm:space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: brand.colors.ink.subtle }}>
          Invoice Dates
        </h3>
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-ui p-2" style={iconContainerStyle}>
            <Calendar size={18} style={iconStyle} aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold" style={nameStyle}>
              Due: {formatDay(invoice.due_date)}
            </p>
            <p className="text-xs" style={subTextStyle}>
              Payment deadline
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2 sm:space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: brand.colors.ink.subtle }}>
          Total Amount
        </h3>
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-ui p-2" style={iconContainerStyle}>
            <Banknote size={18} style={iconStyle} aria-hidden="true" />
          </div>
          <div>
            {showLines &&
              lines.map((line) => (
                <p key={line.label} className="text-xs" style={subTextStyle}>
                  {line.label}
                  {line.detail ? ` (${line.detail})` : ""}: {formatMoney(Number(line.amount))}
                </p>
              ))}
            {hasDiscount && (
              <>
                <p className="text-xs" style={subTextStyle}>
                  Subtotal: {formatMoney(subtotal)}
                </p>
                <p className="text-xs font-semibold" style={{ color: brand.colors.success.text }}>
                  Discount ({percentText(discountPercent)}%): − {formatMoney(discountAmount)}
                </p>
                {invoice.discount_reason && (
                  <p className="text-xs" style={subTextStyle}>
                    {invoice.discount_reason}
                  </p>
                )}
              </>
            )}
            <p className="text-sm font-bold" style={nameStyle}>
              Total due: {formatMoney(amountDue)}
            </p>
            <p className="text-xs" style={subTextStyle}>
              {invoice.invoice_kind === "extension"
                ? "Additional rental extension charge"
                : hasDiscount
                  ? "After discount"
                  : "Total invoice value"}
            </p>
            {invoice.paid_back?.map((line, i) => (
              <p key={`${line.paid_at}-${i}`} className="text-xs font-semibold" style={subTextStyle}>
                Paid back to you {formatDay(line.paid_at)}: − {formatMoney(Number(line.amount))}
                {line.reference ? ` (${line.reference})` : ""}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
