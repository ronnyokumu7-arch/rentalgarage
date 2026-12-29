"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { invoicesApi } from "@/lib/api/invoices";
import {
  CircleNotch as Loader2,
  WarningCircle as AlertCircle,
  FileText,
  CheckCircle as CheckCircle2,
  Download,
  XCircle,
  PaperPlaneTilt as Send,
  ArrowUpRight,
} from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";
import { usePublicInvoice } from "@/hooks/public-docs/usePublicInvoice";
import { brand } from "@/lib/brand";
import { invoiceDocumentWord, invoiceFileName } from "@/lib/invoice-document";
import "@/app/public.css";

import PublicInvoiceHeader from "@/components/public-docs/PublicInvoiceHeader";
import PublicInvoiceDetails from "@/components/public-docs/PublicInvoiceDetails";
import PublicInvoicePaymentChannels from "@/components/public-docs/PublicInvoicePaymentChannels";
import PublicInvoicePaymentForm from "@/components/public-docs/PublicInvoicePaymentForm";
import PublicDepositLine from "@/components/public-docs/PublicDepositLine";
import PublicBookingConfirmation from "@/components/public-docs/PublicBookingConfirmation";
import PublicQuotationActions from "@/components/public-docs/PublicQuotationActions";
import PublicRescheduleModal from "@/components/public-docs/PublicRescheduleModal";

export default function PublicInvoicePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const portalToken = searchParams.get("portal");
  const token = params.token as string;
  const {
    invoice,
    loading,
    error,
    isPaying,
    handleRecordPayment,
    isAccepting,
    isCancelling,
    isRescheduling,
    isConfirmingBooking,
    handleAccept,
    handleConfirmBooking,
    handleCancel,
    handleReschedule,
  } = usePublicInvoice(token);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!invoice || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      const res = await invoicesApi.downloadPdfByToken(token);
      const blob = res.data instanceof Blob ? res.data : new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = invoiceFileName(invoice);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success(APP_MESSAGES.pdfDownloaded);
    } catch {
      toast.error(APP_MESSAGES.pdfDownloadFailed);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4 force-light"
        style={{ backgroundColor: brand.colors.light.bg }}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="h-10 w-10 animate-spin" style={{ color: brand.colors.primary }} aria-hidden="true" />
          <p className="font-medium text-sm sm:text-base" style={{ color: brand.colors.ink.muted }}>
            Loading details...
          </p>
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4 sm:p-6 force-light"
        style={{ backgroundColor: brand.colors.light.bg }}
      >
        <div
          className="max-w-md w-full rounded-ui p-6 sm:p-8 text-center"
          style={{
            background: brand.colors.light.surface,
            boxShadow: brand.colors.shadows.sm,
            border: `1px solid ${brand.colors.light.surfaceBorder}`,
          }}
        >
          <div
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-4"
            style={{ backgroundColor: brand.colors.danger.bg }}
          >
            <AlertCircle
              className="h-7 w-7 sm:h-8 sm:w-8"
              style={{ color: brand.colors.danger.main }}
              aria-hidden="true"
            />
          </div>
          <h1 className="text-lg sm:text-xl font-bold mb-2" style={{ color: brand.colors.ink.primary }}>
            Unavailable
          </h1>
          <p className="text-xs sm:text-sm mb-6" style={{ color: brand.colors.ink.muted }}>
            {error || "This link is invalid or has expired."}
          </p>
          <p className="text-xs" style={{ color: brand.colors.ink.subtle }}>
            Please contact the rental agency for a new link.
          </p>
        </div>
      </div>
    );
  }

  const isQuotation = invoice.doc_type === "quotation";
  const isPaid = invoice.status === "paid";
  const isVoid = invoice.status === "void";
  const showContractCta =
    !isQuotation && !isVoid && invoice.contract_signed === false && Boolean(invoice.contract_token);

  // ✅ Honest math: pending proof total + the balance still UNREPORTED.
  const pendingAmount = Number(invoice.pending_amount || 0);
  const remainingAmount = Number(invoice.remaining_balance || 0);
  const unreportedAmount = Math.max(0, remainingAmount - pendingAmount);
  const fmt = (n: number) => `${invoice.currency_code} ${n.toLocaleString()}`;

  const bannerState = (() => {
    if (isVoid) {
      return {
        bg: brand.colors.danger.bg,
        iconBg: brand.colors.danger.bg,
        icon: <XCircle className="h-5 w-5 shrink-0" style={{ color: brand.colors.danger.main }} aria-hidden="true" />,
        title: isQuotation ? "Quotation Cancelled" : "Invoice Voided",
        subtitle: "This document has been cancelled. Please contact the agency for a new one.",
        textColor: brand.colors.danger.text,
      };
    }
    if (isQuotation) {
      return {
        bg: brand.colors.primaryMuted,
        iconBg: brand.colors.primaryMuted,
        icon: <Send className="h-5 w-5 shrink-0" style={{ color: brand.colors.primary }} aria-hidden="true" />,
        title: "Quotation Ready",
        subtitle: "Review the details below and accept to confirm your booking.",
        textColor: brand.colors.primary,
      };
    }
    if (isPaid) {
      return {
        bg: brand.colors.success.bg,
        iconBg: brand.colors.success.bg,
        icon: (
          <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: brand.colors.success.main }} aria-hidden="true" />
        ),
        title:
          invoice.invoice_kind === "deposit"
            ? "Deposit Paid"
            : invoice.invoice_kind === "extras"
              ? "Extra Charges Paid"
              : "Invoice Fully Paid",
        subtitle:
          invoice.invoice_kind === "deposit"
            ? "It's held for you and given back when you return the car, less any extra charges."
            : "Thank you for your payment.",
        textColor: brand.colors.success.text,
      };
    }
    if (invoice.payment_reported) {
      return {
        bg: brand.colors.warning.bg,
        iconBg: brand.colors.warning.bg,
        icon: (
          <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: brand.colors.warning.main }} aria-hidden="true" />
        ),
        title: "Payment Reported",
        subtitle:
          unreportedAmount > 0
            ? `${fmt(pendingAmount)} awaiting confirmation. You can still report the remaining ${fmt(unreportedAmount)} below.`
            : `${fmt(pendingAmount)} awaiting confirmation. The agency will update your invoice after confirming receipt.`,
        textColor: brand.colors.warning.text,
      };
    }
    return {
      bg: brand.colors.info.bg,
      iconBg: brand.colors.info.bg,
      icon: <FileText className="h-5 w-5 shrink-0" style={{ color: brand.colors.info.main }} aria-hidden="true" />,
      title:
        invoice.invoice_kind === "deposit"
          ? "Security Deposit"
          : invoice.invoice_kind === "extras"
            ? "Extra Charges"
            : "Pending Payment",
      subtitle:
        invoice.invoice_kind === "deposit"
          ? "Held for you and given back when you return the car, less any extra charges."
          : invoice.invoice_kind === "extras"
            ? "Charges added when the car came back. Please arrange payment."
            : "Please review the details below and arrange payment.",
      textColor: brand.colors.info.text,
    };
  })();

  return (
    <div
      className="min-h-screen py-6 sm:py-12 px-3 sm:px-6 lg:px-8 force-light"
      style={{
        backgroundColor: brand.colors.light.bg,
        paddingBottom: showContractCta ? "calc(env(safe-area-inset-bottom, 0px) + 8rem)" : undefined,
      }}
    >
      <div className="max-w-4xl mx-auto">
        {portalToken && (
          <a
            href={`/portal/${portalToken}`}
            className="mb-4 inline-flex items-center gap-2 rounded-ui border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50"
          >
            ← Back to your client portal
          </a>
        )}

        {/* ✅ Main document card */}
        <div
          className="rounded-ui sm:rounded-ui overflow-hidden"
          style={{
            background: brand.colors.light.surface,
            boxShadow: brand.colors.shadows.xl,
            border: `1px solid ${brand.colors.light.surfaceBorder}`,
          }}
        >
          {/* ✅ Letterhead is now the top of the document */}
          <PublicInvoiceHeader invoice={invoice} />

          {/* Status Banner */}
          <div
            className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b"
            style={{
              borderColor: brand.colors.light.surfaceBorder,
              backgroundColor: bannerState.bg,
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: bannerState.iconBg }}
              >
                {bannerState.icon}
              </div>
              <div>
                <h3 className="text-sm font-bold" style={{ color: bannerState.textColor }}>
                  {bannerState.title}
                </h3>
                <p className="text-xs" style={{ color: bannerState.textColor }}>
                  {bannerState.subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-ui
                        text-xs font-semibold transition-all shrink-0
                        disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                backgroundColor: brand.colors.light.surface,
                border: `1px solid ${brand.colors.light.surfaceBorder}`,
                color: brand.colors.ink.muted,
                boxShadow: brand.colors.shadows.sm,
              }}
              onMouseEnter={(e) => {
                if (!isDownloadingPdf) {
                  e.currentTarget.style.backgroundColor = brand.colors.light.surfaceHover;
                  e.currentTarget.style.borderColor = brand.colors.light.surfaceBorderStrong;
                }
              }}
              onMouseLeave={(e) => {
                if (!isDownloadingPdf) {
                  e.currentTarget.style.backgroundColor = brand.colors.light.surface;
                  e.currentTarget.style.borderColor = brand.colors.light.surfaceBorder;
                }
              }}
            >
              {isDownloadingPdf ? (
                <>
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Generating PDF...
                </>
              ) : (
                <>
                  <Download size={14} aria-hidden="true" /> Download{" "}
                  {isQuotation ? "PDF" : invoiceDocumentWord(invoice).toLowerCase()}
                </>
              )}
            </button>
          </div>

          <div className="p-4 sm:p-8">
            <PublicInvoiceDetails invoice={invoice} />

            {isQuotation ? (
              <PublicQuotationActions
                invoice={invoice}
                isAccepting={isAccepting}
                isCancelling={isCancelling}
                onAccept={handleAccept}
                onOpenReschedule={() => setRescheduleOpen(true)}
                onCancel={handleCancel}
              />
            ) : (
              <>
                <PublicBookingConfirmation
                  invoice={invoice}
                  isConfirming={isConfirmingBooking}
                  onConfirm={handleConfirmBooking}
                />
                <PublicDepositLine invoice={invoice} portalToken={portalToken} />
                {!isPaid && !isVoid && unreportedAmount > 0 && (
                  // ✅ Form always available while there's an unreported balance.
                  <>
                    <PublicInvoicePaymentChannels invoice={invoice} />
                    <PublicInvoicePaymentForm
                      invoice={invoice}
                      isPaying={isPaying}
                      onRecordPayment={handleRecordPayment}
                    />
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* ✅ Footer */}
        <div className="mt-6 sm:mt-8 text-center">
          <p className="text-xs" style={{ color: brand.colors.ink.faint }}>
            Secured by Rental Garage • {isQuotation ? "Quotation" : "Invoice"} generated on{" "}
            {invoice.created_at ? new Date(invoice.created_at).toLocaleDateString() : "—"}
          </p>
        </div>
      </div>

      {showContractCta && invoice.contract_token && (
        <div
          className="fixed inset-x-0 bottom-0 z-50 border-t px-4 pt-3 shadow-[0_-8px_24px_rgba(15,23,42,0.10)] sm:px-6 sm:pt-4"
          style={{
            backgroundColor: brand.colors.light.surface,
            borderColor: brand.colors.light.surfaceBorder,
            paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)",
          }}
        >
          <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-center sm:text-left">
              <p className="text-sm font-bold" style={{ color: brand.colors.ink.primary }}>
                Have you signed your rental contract yet?
              </p>
              <p className="mt-0.5 text-xs" style={{ color: brand.colors.ink.muted }}>
                Review and sign the contract to complete your booking.
              </p>
            </div>
            <a
              href={`/contracts/view/${invoice.contract_token}${portalToken ? `?portal=${encodeURIComponent(portalToken)}` : ""}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-ui px-6 py-3 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 sm:w-auto"
              style={{
                background: brand.colors.primaryGradient,
                boxShadow: `0 8px 18px ${brand.colors.primaryGlow}`,
              }}
            >
              Sign Contract <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      <PublicRescheduleModal
        invoice={invoice}
        isOpen={rescheduleOpen}
        isSubmitting={isRescheduling}
        onClose={() => setRescheduleOpen(false)}
        onSubmit={async (pickupAt, returnAt) => {
          await handleReschedule(pickupAt, returnAt);
          setRescheduleOpen(false);
        }}
      />
    </div>
  );
}
