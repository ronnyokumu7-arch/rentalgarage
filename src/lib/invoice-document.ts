// src/lib/invoice-document.ts
// What an invoice's PDF is called. The PDF follows the money (app/services/invoice_pdf.py
// on the server): fully paid it is a receipt, before that an invoice.

type InvoiceLike = {
  invoice_number?: string | null;
  status?: string | null;
  doc_type?: string | null;
  amount_due?: number | string | null;
  amount_paid?: number | string | null;
};

/** Is this invoice paid in full (so its PDF is a receipt)? */
export function isPaidInFull(inv: InvoiceLike): boolean {
  if (inv.status === "void" || inv.doc_type === "quotation") return false;
  const due = Number(inv.amount_due ?? 0);
  const paid = Number(inv.amount_paid ?? 0);
  return inv.status === "paid" || (paid > 0 && paid >= due);
}

/** "Receipt", "Invoice" or "Quotation". */
export function invoiceDocumentWord(inv: InvoiceLike): "Receipt" | "Invoice" | "Quotation" {
  if (inv.doc_type === "quotation" && inv.status !== "void") return "Quotation";
  return isPaidInFull(inv) ? "Receipt" : "Invoice";
}

export function invoiceFileName(inv: InvoiceLike, fallbackId?: number): string {
  return `${invoiceDocumentWord(inv)}_${inv.invoice_number || fallbackId || "document"}.pdf`;
}
