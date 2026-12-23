"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CalendarDots as CalendarDays,
  Car,
  CheckCircle,
  CircleNotch as Loader2,
  FileText,
  WarningCircle,
} from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";
import { quotationsApi, type PublicQuotation } from "@/lib/api/invoices";
import { brand } from "@/lib/brand";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import "@/app/public.css";

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function ClientPortalPage() {
  const params = useParams();
  const token = params.token as string;
  const [quotation, setQuotation] = useState<PublicQuotation | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // `silent` re-reads keep the page as it is if they fail.
  const refresh = useCallback(
    async (silent = false) => {
      try {
        const data = await quotationsApi.publicView(token);
        setQuotation(data);
        setError(null);
      } catch (err: unknown) {
        if (silent) return;
        const apiError = err as { response?: { data?: { detail?: string } } };
        setError(apiError.response?.data?.detail || "This client link is unavailable.");
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Keep this shared page current when staff verify the client or change the
  // booking. Not while the client is acting, so nothing moves under them.
  useLiveRefresh(refresh, !accepting && !continuing, ["quotations", "clients", "bookings"]);

  const accept = async () => {
    if (accepting) return;
    setAccepting(true);
    try {
      setQuotation(await quotationsApi.acceptPublic(token));
      toast.success(APP_MESSAGES.toastQuotationAccepted);
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { detail?: string } } };
      toast.error(apiError.response?.data?.detail || APP_MESSAGES.toastCouldNotAcceptThisQuotation);
      await refresh(true);
    } finally {
      setAccepting(false);
    }
  };

  const continueBooking = async () => {
    if (continuing) return;
    setContinuing(true);
    try {
      setQuotation(await quotationsApi.continuePublic(token));
      toast.success(APP_MESSAGES.toastYourBookingDocumentsAreReady);
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { detail?: string } } };
      toast.error(apiError.response?.data?.detail || APP_MESSAGES.toastCouldNotPrepareYourBookingDocuments);
      await refresh(true);
    } finally {
      setContinuing(false);
    }
  };

  const page = "min-h-screen px-3 py-6 sm:px-6 sm:py-12 force-light";
  if (loading)
    return (
      <main className={`${page} flex items-center justify-center`} style={{ background: brand.colors.light.bg }}>
        <Loader2
          size={32}
          className="animate-spin"
          style={{ color: brand.colors.primary }}
          aria-label="Loading client portal"
        />
      </main>
    );
  if (error || !quotation)
    return (
      <main className={`${page} flex items-center justify-center`} style={{ background: brand.colors.light.bg }}>
        <section className="w-full max-w-md rounded-ui bg-white p-6 text-center shadow-xl">
          <WarningCircle size={32} className="mx-auto mb-3 text-red-500" aria-hidden="true" />
          <h1 className="text-lg font-bold">Portal unavailable</h1>
          <p className="mt-2 text-sm text-stone-600">{error || "We could not load this quotation."}</p>
        </section>
      </main>
    );

  const accepted = quotation.status === "accepted";
  const verified = quotation.client_status === "active" && quotation.client_verification_status === "verified";

  return (
    <main className={page} style={{ background: brand.colors.light.bg }}>
      <div className="mx-auto max-w-3xl">
        <header className="mb-5 flex items-center gap-3">
          {quotation.tenant_logo_url ? (
            <img src={quotation.tenant_logo_url} alt="" className="h-11 w-11 rounded-ui object-contain bg-white" />
          ) : (
            <div className="h-11 w-11 rounded-ui bg-white flex items-center justify-center">
              <FileText size={20} style={{ color: brand.colors.primary }} aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs text-stone-500">Client portal</p>
            <h1 className="truncate text-base font-bold text-stone-900">{quotation.tenant_name}</h1>
          </div>
        </header>

        <section className="overflow-hidden rounded-ui border border-stone-200 bg-white shadow-xl">
          <div className="border-b border-stone-200 bg-stone-50 px-5 py-5 sm:px-8">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Quotation {quotation.quotation_number}
            </p>
            <h2 className="mt-1 text-xl font-bold text-stone-900">Hello {quotation.client_name}</h2>
            <p className="mt-1 text-sm text-stone-600">
              Review the details and complete the steps that are available to you.
            </p>
            {quotation.status === "sent" && (
              <p className="mt-2 text-xs font-medium text-amber-700">
                Offer valid until {new Date(quotation.share_token_expires_at).toLocaleDateString()}.
              </p>
            )}
          </div>

          <div className="p-5 sm:p-8">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-ui border border-stone-200 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-stone-800">
                  <Car size={17} aria-hidden="true" /> Vehicle
                </div>
                <p className="text-sm text-stone-700">
                  {quotation.vehicle_name} · {quotation.vehicle_plate}
                </p>
              </div>
              <div className="rounded-ui border border-stone-200 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-stone-800">
                  <CalendarDays size={17} aria-hidden="true" /> Rental dates
                </div>
                <p className="text-xs text-stone-700">Pickup: {formatDate(quotation.pickup_at)}</p>
                <p className="mt-1 text-xs text-stone-700">Return: {formatDate(quotation.scheduled_return_at)}</p>
              </div>
            </div>

            {(quotation.pickup_location || quotation.return_location || quotation.destination) && (
              <div className="mt-3 rounded-ui border border-stone-200 p-4 text-sm text-stone-700">
                {quotation.pickup_location && <p>Pickup location: {quotation.pickup_location}</p>}
                {quotation.return_location && <p className="mt-1">Return location: {quotation.return_location}</p>}
                {quotation.destination && <p className="mt-1">Destination: {quotation.destination}</p>}
              </div>
            )}

            <div className="mt-5 rounded-ui bg-stone-50 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-stone-600">Daily rate</span>
                <span className="font-semibold text-stone-900">
                  {quotation.currency_code} {Number(quotation.daily_rate).toLocaleString()}
                </span>
              </div>
              {Number(quotation.discount_amount) > 0 && (
                <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                  <span className="text-stone-600">Discount</span>
                  <span className="font-semibold text-green-700">
                    − {quotation.currency_code} {Number(quotation.discount_amount).toLocaleString()}
                  </span>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-3">
                <span className="text-sm font-bold text-stone-900">Quotation total</span>
                <span className="text-lg font-bold text-stone-900">
                  {quotation.currency_code} {Number(quotation.amount_due).toLocaleString()}
                </span>
              </div>
            </div>
            {quotation.notes && <p className="mt-4 whitespace-pre-wrap text-sm text-stone-600">{quotation.notes}</p>}

            <div className="mt-6 space-y-3">
              <div
                className={`rounded-ui border p-4 ${accepted ? "border-green-200 bg-green-50" : "border-blue-200 bg-blue-50"}`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                  {accepted ? (
                    <CheckCircle size={18} className="text-green-600" aria-hidden="true" />
                  ) : (
                    <FileText size={18} className="text-blue-600" aria-hidden="true" />
                  )}
                  {accepted ? "Quotation accepted" : "Review and accept quotation"}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                  {accepted
                    ? "Your offer is accepted. The next available step is client intake and verification."
                    : "Accepting confirms that you agree with this offer. You can return to this same portal link at any time."}
                </p>
                {!accepted && (
                  <button
                    type="button"
                    onClick={accept}
                    disabled={accepting || quotation.status !== "sent"}
                    className="mt-3 w-full rounded-ui px-4 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto"
                    style={{ background: brand.colors.primary }}
                  >
                    {accepting ? "Accepting…" : "Accept quotation"}
                  </button>
                )}
              </div>

              {accepted && !quotation.client_id && (
                <div className="rounded-ui border border-amber-200 bg-amber-50 p-4">
                  <h3 className="text-sm font-bold text-stone-900">Client details and verification</h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    Complete the secure client intake form. The agency will review and verify the submitted details
                    before preparing the booking documents.
                  </p>
                  <a
                    href={`/invite/${token}?from=portal`}
                    className="mt-3 inline-flex w-full items-center justify-center rounded-ui px-4 py-3 text-sm font-bold text-white sm:w-auto"
                    style={{ background: brand.colors.primary }}
                  >
                    Continue to client intake
                  </a>
                </div>
              )}

              {accepted && quotation.client_id && !verified && (
                <div className="rounded-ui border border-amber-200 bg-amber-50 p-4">
                  <h3 className="text-sm font-bold text-stone-900">Verification in progress</h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    Your details are with the agency for review. This page refreshes automatically, so you can return
                    here later using the same link.
                  </p>
                </div>
              )}

              {accepted && quotation.client_verification_token && (
                <a
                  href={`/vetting/${quotation.client_verification_token}?portal=${token}`}
                  className="block rounded-ui border border-amber-200 bg-amber-50 p-4 hover:bg-amber-100/60"
                >
                  <h3 className="text-sm font-bold text-stone-900">Complete identity verification</h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600">
                    Submit the required documents and selfie. You can return to this portal after submitting.
                  </p>
                  <span
                    className="mt-3 inline-flex rounded-ui px-3 py-2 text-xs font-bold text-white"
                    style={{ background: brand.colors.primary }}
                  >
                    Continue verification
                  </span>
                </a>
              )}

              {verified && !quotation.booking_id && (
                <div className="rounded-ui border border-green-200 bg-green-50 p-4">
                  <h3 className="text-sm font-bold text-stone-900">Identity verified</h3>
                  <p className="mt-1 text-xs text-stone-600">
                    Your details are verified. Continue to confirm vehicle availability and prepare your contract and
                    payment details.
                  </p>
                  <button
                    type="button"
                    onClick={continueBooking}
                    disabled={continuing}
                    className="mt-3 w-full rounded-ui px-4 py-3 text-sm font-bold text-white disabled:opacity-50 sm:w-auto"
                    style={{ background: brand.colors.primary }}
                  >
                    {continuing ? "Preparing…" : "Continue to booking documents"}
                  </button>
                </div>
              )}
              {verified && quotation.booking_id && (
                <div className="rounded-ui border border-green-200 bg-green-50 p-4">
                  <h3 className="text-sm font-bold text-stone-900">Identity verified</h3>
                  <p className="mt-1 text-xs text-stone-600">
                    Your booking documents are ready below. You can complete the contract and payment steps in either
                    order.
                  </p>
                </div>
              )}

              {quotation.booking_id && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {quotation.contract_token && (
                    <a
                      href={`/contracts/view/${quotation.contract_token}?portal=${token}`}
                      className="rounded-ui border border-stone-200 p-4 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
                    >
                      <p className="text-2xs font-bold uppercase tracking-wider text-stone-500">
                        Contract · Booking #{quotation.booking_id}
                      </p>
                      <p className="mt-1 text-sm font-bold text-stone-900">
                        {quotation.contract_signed ? "Contract signed" : "Review and sign contract"}
                      </p>
                      {quotation.contract_signed && !quotation.handover_signed && (
                        <p className="mt-1 text-xs text-amber-700">Handover checklist still needs your attention.</p>
                      )}
                      {quotation.handover_signed && (
                        <p className="mt-1 text-xs text-green-700">Handover checklist complete.</p>
                      )}
                    </a>
                  )}
                  {quotation.invoice_token && (
                    <a
                      href={`/invoice/${quotation.invoice_token}?portal=${token}`}
                      className="rounded-ui border border-stone-200 p-4 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
                    >
                      <p className="text-2xs font-bold uppercase tracking-wider text-stone-500">
                        Invoice · {quotation.invoice_status?.replaceAll("_", " ")}
                      </p>
                      <p className="mt-1 text-sm font-bold text-stone-900">
                        {quotation.invoice_status === "paid" ? "Invoice paid" : "View payment details"}
                      </p>
                      <p className="mt-1 text-xs text-stone-600">
                        {quotation.currency_code} {Number(quotation.invoice_amount_paid || 0).toLocaleString()} paid of{" "}
                        {Number(quotation.invoice_amount_due || 0).toLocaleString()}
                      </p>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        <footer className="mt-5 text-center text-xs text-stone-500">
          Questions? {quotation.tenant_phone || quotation.tenant_email || quotation.tenant_name}
        </footer>
      </div>
    </main>
  );
}
