// src/hooks/public-docs/usePublicInvoice.ts
import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useCallback } from "react";
import { invoicesApi } from "@/lib/api/invoices";
import toast from "@/lib/notifications";
import { getApiErrorMessage } from "@/lib/api-error";
import type { PaymentMethod, PublicInvoiceView } from "@/lib/types";
import { confirmAction } from "@/lib/utils/confirmAction";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export function usePublicInvoice(token: string) {
  const [invoice, setInvoice] = useState<PublicInvoiceView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  // ✅ LIFECYCLE: states for public quotation actions
  const [isAccepting, setIsAccepting] = useState(false);
  const [isConfirmingBooking, setIsConfirmingBooking] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isRescheduling, setIsRescheduling] = useState(false);

  // `silent` re-reads keep the invoice on screen: no loading page, and a
  // failed re-read leaves the last good copy in place.
  const fetchInvoice = useCallback(
    async (silent = false) => {
      try {
        if (!silent) {
          setLoading(true);
          setError(null);
        }
        const data = await invoicesApi.getByToken(token, { skipToast: true });
        setInvoice(data as PublicInvoiceView);
        setError(null);
      } catch (err: any) {
        if (silent) return;
        const msg = err.response?.data?.detail || "This link is invalid or has expired.";
        setError(msg);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [token]
  );

  const handleRecordPayment = async (amount: number, method: PaymentMethod, reference: string) => {
    if (!invoice) return;
    setIsPaying(true);
    try {
      const updatedInvoice = await invoicesApi.recordPaymentByToken(token, {
        amount,
        method,
        reference: reference || undefined,
      });
      setInvoice(updatedInvoice);
      toast.success(APP_MESSAGES.toastPaymentReportedItWillUpdateAfterTheAgencyConfirmsRe);
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, APP_MESSAGES.toastFailedToRecordPayment2));
    } finally {
      setIsPaying(false);
    }
  };

  // =============================================================================
  // ✅ LIFECYCLE: Public quotation actions (client-driven)
  // =============================================================================

  /**
   * ✅ Client accepts the quotation:
   *   quotation→invoice + booking pending→confirmed + auto-contract (atomic)
   */
  const handleAccept = async () => {
    if (!token) return;
    setIsAccepting(true);
    try {
      const updatedInvoice = await invoicesApi.acceptPublic(token);
      setInvoice(updatedInvoice);
      toast.success(APP_MESSAGES.toastBookingConfirmedInvoiceContractGenerated);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastFailedToAcceptQuotation);
    } finally {
      setIsAccepting(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!token || !invoice || invoice.doc_type !== "invoice") return;
    if (!(await confirmAction("Confirm this booking? This will notify the rental agency that you are ready to proceed.")))
      return;
    setIsConfirmingBooking(true);
    try {
      const updatedInvoice = await invoicesApi.confirmBookingPublic(token);
      setInvoice(updatedInvoice);
      toast.success(APP_MESSAGES.toastBookingConfirmRequestedSuccessfully);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastFailedToConfirmBookingPublic);
    } finally {
      setIsConfirmingBooking(false);
    }
  };

  /**
   * ✅ Client cancels: booking→cancelled (reason=client_cancelled) + invoice void
   */
  const handleCancel = async () => {
    if (!token) return;
    if (!(await confirmAction("Are you sure you want to cancel this booking? This will void the quotation."))) return;
    setIsCancelling(true);
    try {
      await invoicesApi.cancelPublic(token);
      toast.success(APP_MESSAGES.bookingCancelled);
      await fetchInvoice(true); // re-fetch to get voided state
    } catch (err: any) {
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastFailedToCancelBooking);
    } finally {
      setIsCancelling(false);
    }
  };

  /**
   * ✅ Client reschedules: re-prices server-side + resets to quotation for re-accept
   */
  const handleReschedule = async (pickupAt: string, returnAt: string) => {
    if (!token) return;
    setIsRescheduling(true);
    try {
      await invoicesApi.reschedulePublic(token, {
        pickup_at: pickupAt,
        scheduled_return_at: returnAt,
      });
      toast.success(APP_MESSAGES.toastScheduleUpdatedPleaseReviewAndConfirmTheNewQuotatio);
      await fetchInvoice(true); // re-fetch to get re-priced quotation
    } catch (err: any) {
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastFailedToReschedule);
    } finally {
      setIsRescheduling(false);
    }
  };

  useEffect(() => {
    if (token) fetchInvoice();
  }, [token, fetchInvoice]);

  // Keep payment and quotation statuses current. Not while the client is
  // acting, so the screen can't change under them.
  const busy = isPaying || isAccepting || isConfirmingBooking || isCancelling || isRescheduling;
  useLiveRefresh(fetchInvoice, Boolean(token) && !busy, ["invoices", "quotations", "payments"]);

  return {
    invoice,
    loading,
    error,
    isPaying,
    handleRecordPayment,

    // ✅ LIFECYCLE: public quotation actions
    isAccepting,
    isConfirmingBooking,
    isCancelling,
    isRescheduling,
    handleAccept,
    handleConfirmBooking,
    handleCancel,
    handleReschedule,

    refetch: () => fetchInvoice(true),
  };
}
