// src/hooks/booking-detail/useBookingActions.ts
// Everything done from the booking page: trip steps (start, return and check in),
// contract, payment link, payments and refunds, deposit and extra charges, cancel, archive. Each action shows one message and
// re-reads the page.
"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { useAuth } from "@/context/auth-context";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/api-error";
import {
  bookingDetailApi,
  bookingInvoiceApi,
  bookingPaymentApi,
  refundApi,
  type BookingOverview,
  type ChargeInput,
  type CheckInInput,
  type DateChange,
  type OverviewCharge,
  type OverviewInvoice,
  type OverviewPayment,
  type OverviewReceipt,
  type OverviewRefund,
  type RecordPaymentInput,
  type RecordRefundInput,
} from "@/lib/api/bookingDetail";
import { formatMoney } from "@/lib/fleet/constants";
import type { BookingMoney } from "@/lib/booking-detail/money";
import toast from "@/lib/notifications";
import type { Booking, CancellationReason } from "@/lib/types";
import { copyText } from "@/lib/utils/clipboard";
import { confirmAction } from "@/lib/utils/confirmAction";
import { saveBlob } from "@/lib/download-blob";
import { invoiceDocumentWord, invoiceFileName } from "@/lib/invoice-document";

export type BookingDialog =
  | "edit"
  | "dates"
  | "cancel"
  | "start"
  | "check_in"
  | "deposit"
  | "add_charge"
  | "void_charge"
  | "send_contract"
  | "record_payment"
  | "reject_payment"
  | "record_refund"
  | "keep_refund"
  | "void_refund";

/** Where Edit booking opens: a card's own "Add" or "Fix" goes straight to its boxes. */
export type EditFocus = "places" | "driver" | "fees" | "notes" | "mileage";

export interface FormFailure {
  message: string;
  fieldErrors?: Record<string, string>;
}

async function copy(text: string) {
  await copyText(text);
}

export function useBookingActions(
  booking: Booking | null,
  overview: BookingOverview | null,
  money: BookingMoney | null,
  reload: (silent?: boolean) => Promise<void>,
  /** Owned by the page, so live updates can pause while a window is open. */
  [dialog, setDialog]: [BookingDialog | null, Dispatch<SetStateAction<BookingDialog | null>>]
) {
  const { user } = useAuth();
  /** Money going out is for the agency owner and admins (the server checks too). */
  const canRefund = user?.role === "tenant_admin" || Boolean(user?.is_tenant_owner);
  const [busy, setBusy] = useState<string | null>(null);
  const [editFocus, setEditFocus] = useState<EditFocus | null>(null);
  /** The refund being undone. */
  const [undoing, setUndoing] = useState<OverviewRefund | null>(null);
  /** The reported payment being turned down. */
  const [rejecting, setRejecting] = useState<OverviewPayment | null>(null);
  /** The extra charge being removed. */
  const [removingCharge, setRemovingCharge] = useState<OverviewCharge | null>(null);

  const run = async (key: string, work: () => Promise<unknown>, success: string, fallback: string) => {
    if (!booking || busy) return false;
    setBusy(key);
    try {
      await work();
      toast.success(success);
      await reload(true);
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, fallback));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const id = booking?.id ?? 0;
  const contract = overview?.contract ?? null;

  /** The invoice money goes against: the open one, or a new one for the booking's total. */
  const invoiceId = async () => {
    let found = money?.mainInvoice?.id;
    if (!found && booking) {
      const made = (await bookingInvoiceApi.make(booking)) as { id?: number; data?: { id?: number } };
      found = made.id ?? made.data?.id;
    }
    if (!found) throw new Error("No invoice");
    return found;
  };

  /** Runs a form's save: closes the window and re-reads on success, else returns why it failed. */
  const submitForm = async (key: string, work: () => Promise<unknown>, success: string, fallback: string) => {
    if (!booking || busy) return null;
    setBusy(key);
    try {
      await work();
      toast.success(success);
      setDialog(null);
      await reload(true);
      return null;
    } catch (error) {
      return { message: getApiErrorMessage(error, fallback), fieldErrors: getApiFieldErrors(error) } as FormFailure;
    } finally {
      setBusy(null);
    }
  };

  return {
    busy,
    dialog,
    canRefund,
    open: (d: BookingDialog) => setDialog(d),
    editFocus,
    openEdit: (focus?: EditFocus) => {
      setEditFocus(focus ?? null);
      setDialog("edit");
    },
    close: () => setDialog(null),

    confirm: () =>
      run("confirm", () => bookingDetailApi.confirm(id), "Booking confirmed.", "We couldn't confirm this booking."),

    /** Start trip with the pickup mileage. Returns why it failed, for the form. */
    start: (pickupMileage: number, withoutHandover = false): Promise<FormFailure | null> =>
      submitForm(
        "start",
        () => bookingDetailApi.start(id, withoutHandover, pickupMileage),
        withoutHandover ? "Trip started without the car checklist." : "Trip started. Enjoy the drive!",
        "We couldn't start this trip."
      ),

    /** The client never took the car: back to confirmed. */
    undoStart: async () => {
      const sure = await confirmAction(
        "Undo the start of this trip? Use this when the client never took the car. The booking goes back to confirmed and the car is available again. You can then start it later or cancel it as a no-show.",
        { confirmLabel: "Undo start" }
      );
      if (!sure) return false;
      return run(
        "undo_start",
        () => bookingDetailApi.undoStart(id),
        "Start undone. The booking is confirmed again.",
        "We couldn't undo the start."
      );
    },

    /** Return the car (if still out) and check it in. Returns why it failed, for the form. */
    checkIn: (input: CheckInInput): Promise<FormFailure | null> =>
      submitForm(
        "check_in",
        () => bookingDetailApi.checkIn(id, input),
        booking?.status === "active" ? "Car returned and checked in." : "Car checked in.",
        "We couldn't check the car in."
      ),

    /** Change the deposit asked (before check-in). */
    setDeposit: (amount: number): Promise<FormFailure | null> =>
      submitForm(
        "deposit",
        () => bookingDetailApi.setDeposit(id, amount),
        amount > 0 ? `Deposit set to ${formatMoney(amount, money?.currency ?? "KES")}.` : "No deposit on this booking.",
        "We couldn't change the deposit."
      ),

    /** A charge found after check-in. */
    addCharge: (input: ChargeInput): Promise<FormFailure | null> =>
      submitForm(
        "add_charge",
        () => bookingDetailApi.addCharge(id, input),
        `${formatMoney(input.amount, money?.currency ?? "KES")} charge added.`,
        "We couldn't add this charge."
      ),

    removingCharge,
    startRemoveCharge: (charge: OverviewCharge) => {
      setRemovingCharge(charge);
      setDialog("void_charge");
    },
    removeCharge: async (reason: string): Promise<FormFailure | null> => {
      if (!removingCharge) return null;
      const result = await submitForm(
        "void_charge",
        () => bookingDetailApi.voidCharge(id, removingCharge.id, reason),
        "Charge removed.",
        "We couldn't remove this charge."
      );
      if (!result) setRemovingCharge(null);
      return result;
    },

    /** Cancel and settle the money. Returns why it failed, for the form. */
    cancel: (reason: CancellationReason, fee: number, note?: string, refund?: number): Promise<FormFailure | null> =>
      submitForm(
        "cancel",
        () => bookingDetailApi.cancel(id, reason, fee, note, refund),
        "Booking cancelled.",
        "We couldn't cancel this booking."
      ),
    archive: () =>
      run("archive", () => bookingDetailApi.archive(id), "Booking archived.", "We couldn't archive this booking."),
    restore: () =>
      run("restore", () => bookingDetailApi.restore(id), "Booking restored.", "We couldn't restore this booking."),

    /** Save new dates. Returns why it failed, for the form. */
    changeDates: (change: DateChange & { note?: string; refund?: number }): Promise<FormFailure | null> =>
      submitForm(
        "dates",
        () => bookingDetailApi.applyChange(id, change),
        "Dates changed.",
        "We couldn't change the dates."
      ),

    /** Makes or refreshes the contract. A signed one is kept as signed, and a new version is made to sign. */
    makeContract: async () => {
      const signed = Boolean(contract?.signed_by_client);
      if (
        signed &&
        !(await confirmAction(
          "Make a new contract version? It takes the booking's latest details, and the client has to sign it. The contract they already signed is kept as it is.",
          { confirmLabel: "Make new version" }
        ))
      )
        return false;
      return run(
        "contract",
        () => bookingDetailApi.makeContract(id),
        signed
          ? "New contract version ready. Send it to the client to sign."
          : contract
            ? "Contract refreshed with the latest details."
            : "Contract ready. Send it to the client next.",
        "We couldn't make the contract."
      );
    },
    copyContractLink: () =>
      contract &&
      run(
        "contract_link",
        async () => copy(await bookingDetailApi.contractLink(contract.id)),
        "Signing link copied. Send it to the client.",
        "We couldn't make the signing link."
      ),
    emailContract: () =>
      contract &&
      run(
        "contract_email",
        () => bookingDetailApi.emailContract(contract.id),
        "Contract emailed to the client.",
        "We couldn't email the contract."
      ),
    /** An earlier version the client signed, exactly as signed. */
    downloadContractVersion: (version: number) =>
      contract &&
      run(
        "contract_pdf",
        async () => {
          const blob = await bookingDetailApi.contractVersionPdf(contract.id, version);
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${contract.contract_number}-v${version}.pdf`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 10_000);
        },
        `Version ${version} downloaded.`,
        "We couldn't download that version."
      ),
    downloadContractOriginal: (version: number) =>
      contract &&
      run(
        "contract_pdf",
        async () => {
          const blob = await bookingDetailApi.contractOriginalPdf(contract.id, version);
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${contract.contract_number}-v${version}-original.pdf`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 10_000);
        },
        `Original of version ${version} downloaded.`,
        "We couldn't download the original."
      ),
    downloadContract: () =>
      contract &&
      run(
        "contract_pdf",
        async () => {
          const blob = await bookingDetailApi.contractPdf(contract.id);
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${contract.contract_number}.pdf`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 10_000);
        },
        "Contract downloaded.",
        "We couldn't download the contract."
      ),

    /** The invoice PDF: a receipt once it is paid in full. */
    downloadInvoice: (invoice: OverviewInvoice) => {
      const word = invoiceDocumentWord(invoice);
      return run(
        `invoice_pdf_${invoice.id}`,
        async () => saveBlob(await bookingDetailApi.invoicePdf(invoice.id), invoiceFileName(invoice)),
        `${word} downloaded.`,
        `We couldn't download the ${word.toLowerCase()}.`
      );
    },
    /** Receipt for one payment that arrived. */
    downloadPaymentReceipt: (payment: OverviewPayment, invoiceNumber?: string) =>
      run(
        `receipt_pdf_${payment.id}`,
        async () =>
          saveBlob(
            await bookingDetailApi.paymentReceipt(payment.id),
            `Receipt_${invoiceNumber ?? "payment"}_${payment.id}.pdf`
          ),
        "Receipt downloaded.",
        "We couldn't download the receipt."
      ),

    /** A receipt's original: exactly as first printed and kept. */
    downloadReceiptOriginal: (receipt: OverviewReceipt) =>
      run(
        `receipt_original_${receipt.id}`,
        async () =>
          saveBlob(
            await bookingDetailApi.receiptOriginalPdf(receipt.invoice_id, receipt.id),
            `receipt-${receipt.receipt_no}-original.pdf`
          ),
        "Original receipt downloaded.",
        "We couldn't download the original receipt."
      ),

    /** Copies the client's payment link, making the invoice first if there isn't one. */
    copyPaymentLink: () =>
      booking &&
      run(
        "payment_link",
        async () => {
          await copy(await bookingInvoiceApi.link(await invoiceId()));
        },
        "Payment link copied. Send it to the client.",
        "We couldn't make the payment link."
      ),

    /** Money staff saw arrive. Returns why it failed, for the form. */
    recordPayment: async (input: RecordPaymentInput, forInvoice?: number): Promise<FormFailure | null> => {
      if (!booking || busy) return null;
      setBusy("record_payment");
      try {
        await bookingPaymentApi.record(forInvoice ?? (await invoiceId()), input);
        toast.success(`${formatMoney(input.amount, input.currency_code)} recorded.`);
        setDialog(null);
        await reload(true);
        return null;
      } catch (error) {
        return {
          message: getApiErrorMessage(error, "We couldn't record this payment."),
          fieldErrors: getApiFieldErrors(error),
        };
      } finally {
        setBusy(null);
      }
    },

    confirmPayment: (payment: OverviewPayment) =>
      run(
        `confirm_payment_${payment.id}`,
        () => bookingPaymentApi.confirm(payment.id),
        `${formatMoney(payment.amount, payment.currency_code)} confirmed and added.`,
        "We couldn't confirm this payment."
      ),

    rejecting,
    startReject: (payment: OverviewPayment) => {
      setRejecting(payment);
      setDialog("reject_payment");
    },
    rejectPayment: async (reason: string): Promise<FormFailure | null> => {
      if (!rejecting || busy) return null;
      setBusy("reject_payment");
      try {
        await bookingPaymentApi.reject(rejecting.id, reason);
        toast.success("Payment report turned down. The client can report a payment again.");
        setDialog(null);
        setRejecting(null);
        await reload(true);
        return null;
      } catch (error) {
        return {
          message: getApiErrorMessage(error, "We couldn't turn this payment down."),
          fieldErrors: getApiFieldErrors(error),
        };
      } finally {
        setBusy(null);
      }
    },

    /** Money paid back to the client. */
    recordRefund: (input: RecordRefundInput): Promise<FormFailure | null> =>
      submitForm(
        "record_refund",
        () => refundApi.record(id, input),
        `${formatMoney(input.amount, money?.currency ?? "KES")} recorded as paid back.`,
        "We couldn't record this refund."
      ),

    /** Keep some or all of what is owed back: no money moves, it stops being owed. */
    keepMoney: (input: { amount: number; reason: string }): Promise<FormFailure | null> =>
      submitForm(
        "keep_refund",
        () => refundApi.keep(id, input),
        `${formatMoney(input.amount, money?.currency ?? "KES")} kept, no refund.`,
        "We couldn't save this."
      ),

    undoing,
    startUndoRefund: (refund: OverviewRefund) => {
      setUndoing(refund);
      setDialog("void_refund");
    },
    undoRefund: async (reason: string): Promise<FormFailure | null> => {
      if (!undoing) return null;
      const result = await submitForm(
        "void_refund",
        () => refundApi.void(undoing.id, reason),
        undoing.kind === "kept"
          ? "Undone. That money shows as owed back again."
          : "Refund undone. That money shows as owed back again.",
        "We couldn't undo this refund."
      );
      if (!result) setUndoing(null);
      return result;
    },
  };
}

export type BookingActions = ReturnType<typeof useBookingActions>;
