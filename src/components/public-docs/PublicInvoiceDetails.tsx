// src/components/public-docs/PublicInvoiceDetails.tsx
"use client";

import { User, Car, Calendar, Money as Banknote, UserCircle } from "@phosphor-icons/react/ssr";
import type { PublicInvoiceView } from "@/lib/types";

interface PublicInvoiceDetailsProps {
  invoice: PublicInvoiceView;
}

export default function PublicInvoiceDetails({ invoice }: PublicInvoiceDetailsProps) {
  const hasDriver = !!(invoice?.driver_name);
  const amountDue = Number(invoice.amount_due);
  const discountPercent = Number(invoice.discount_percent || 0);
  const discountAmount = Number(invoice.discount_amount || 0);
  const hasDiscount = discountPercent > 0 && discountAmount > 0;
  const discountPercentDisplay = discountPercent.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
  const subtotal = amountDue + (hasDiscount ? discountAmount : 0);
  const formatMoney = (amount: number) =>
    `${invoice.currency_code} ${amount.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const sectionTitleStyle: React.CSSProperties = {
    fontSize: '0.75rem',
    fontWeight: 700,
    color: '#78716C',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  };

  const iconContainerStyle: React.CSSProperties = {
    padding: '0.5rem',
    background: '#FAF9F7',
    borderRadius: '0.5rem',
    flexShrink: 0,
    border: '1px solid rgba(28, 25, 23, 0.06)',
  };

  const iconStyle: React.CSSProperties = {
    color: '#57534E',
  };

  const nameStyle: React.CSSProperties = {
    fontSize: '0.875rem',
    fontWeight: 700,
    color: '#1C1917',
  };

  const subTextStyle: React.CSSProperties = {
    fontSize: '0.75rem',
    color: '#57534E',
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8">
      <div className="space-y-2 sm:space-y-4">
        <h3 style={sectionTitleStyle}>Client Details</h3>
        <div className="flex items-start gap-3">
          <div style={iconContainerStyle}>
            <User size={18} style={iconStyle} aria-hidden="true" />
          </div>
          <div>
            <p style={nameStyle}>{invoice.client_name}</p>
            <p style={subTextStyle}>{invoice.client_phone || "Renter"}</p>
          </div>
        </div>
      </div>

      <div className="space-y-2 sm:space-y-4">
        <h3 style={sectionTitleStyle}>Vehicle Details</h3>
        <div className="flex items-start gap-3">
          <div style={iconContainerStyle}>
            <Car size={18} style={iconStyle} aria-hidden="true" />
          </div>
          <div>
            <p style={nameStyle}>
              {invoice.vehicle_name || invoice.vehicle_description || "N/A"}
            </p>
            <p 
              className="text-xs font-mono"
              style={{ color: '#57534E' }}
            >
              {invoice.vehicle_plate || "Rental Vehicle"}
            </p>
          </div>
        </div>
      </div>

      {hasDriver && (
        <div className="space-y-2 sm:space-y-4">
          <h3 style={sectionTitleStyle}>Assigned Driver</h3>
          <div className="flex items-start gap-3">
            <div style={iconContainerStyle}>
              <UserCircle size={18} style={iconStyle} aria-hidden="true" />
            </div>
            <div>
              <p style={nameStyle}>{invoice.driver_name}</p>
              <p style={subTextStyle}>{invoice.driver_phone || "—"}</p>
              {invoice.driver_dl_number && (
                <p 
                  className="text-xs font-mono"
                  style={{ color: '#57534E' }}
                >
                  DL {invoice.driver_dl_number}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2 sm:space-y-4">
        <h3 style={sectionTitleStyle}>Invoice Dates</h3>
        <div className="flex items-start gap-3">
          <div style={iconContainerStyle}>
            <Calendar size={18} style={iconStyle} aria-hidden="true" />
          </div>
          <div>
            <p style={nameStyle}>Due: {new Date(invoice.due_date).toLocaleDateString()}</p>
            <p style={subTextStyle}>Payment deadline</p>
          </div>
        </div>
      </div>

      <div className="space-y-2 sm:space-y-4">
        <h3 style={sectionTitleStyle}>Total Amount</h3>
        <div className="flex items-start gap-3">
          <div style={iconContainerStyle}>
            <Banknote size={18} style={iconStyle} aria-hidden="true" />
          </div>
          <div>
            {hasDiscount && (
              <>
                <p style={subTextStyle}>Subtotal: {formatMoney(subtotal)}</p>
                <p className="text-xs font-semibold text-emerald-700">
                  Discount ({discountPercentDisplay}%): − {formatMoney(discountAmount)}
                </p>
                {invoice.discount_reason && (
                  <p style={subTextStyle}>{invoice.discount_reason}</p>
                )}
              </>
            )}
            <p style={nameStyle}>Total due: {formatMoney(amountDue)}</p>
            <p style={subTextStyle}>
              {invoice.invoice_kind === "extension"
                ? "Additional rental extension charge"
                : hasDiscount
                  ? "After discount"
                  : "Total invoice value"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
