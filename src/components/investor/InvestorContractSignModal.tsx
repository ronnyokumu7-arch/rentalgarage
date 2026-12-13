"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useRef } from "react";
import { 
  CheckCircle, 
  WarningCircle as AlertCircle, 
  CircleNotch as Loader2, 
  PencilLine as PenLine, 
  Download, 
  Eraser 
} from "@phosphor-icons/react/ssr";
import { investorContractsApi } from "@/lib/api/investorContracts";
import { getApiErrorMessage } from "@/lib/api-error";
import type { InvestorContract } from "@/lib/types";
import toast from "@/lib/notifications";
import Modal from "@/components/ui/Modal";
import SignaturePad, { SignaturePadRef } from "@/components/public-docs/SignaturePad";

interface InvestorContractSignModalProps {
  contract: InvestorContract;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultRole?: "agency" | "investor";
  vehiclePlate?: string;
}

export default function InvestorContractSignModal({
  contract,
  isOpen,
  onClose,
  onSuccess,
  defaultRole = "investor",
  vehiclePlate,
}: InvestorContractSignModalProps) {
  const signatureRef = useRef<SignaturePadRef>(null);
  
  const [isSigning, setIsSigning] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isAgreed, setIsAgreed] = useState(false);
  const signerRole = defaultRole;
  const fullyExecuted = contract.signed_by_agency && contract.signed_by_investor;

  if (!isOpen) return null;

  const handleClear = () => {
    signatureRef.current?.clear();
  };

  const handleSign = async () => {
    const signatureDataUrl = signatureRef.current?.getSignature();
    
    if (!signatureDataUrl || signatureDataUrl.length < 100) {
      toast.error(APP_MESSAGES.signatureRequired);
      return;
    }

    if (!isAgreed) {
      toast.error(APP_MESSAGES.toastPleaseAgreeToTheTermsBeforeSigning);
      return;
    }

    setIsSigning(true);
    try {
      const signedContract = await investorContractsApi.sign(contract.id, {
        signature: signatureDataUrl,
        signer_role: signerRole,
      });

      toast.success(
        signedContract.signed_by_agency && signedContract.signed_by_investor
          ? APP_MESSAGES.contractSigned
          : `${signerRole === "agency" ? "Agency" : "Investor"} signature saved. Waiting for the other party.`,
      );
      onSuccess();
      onClose();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, APP_MESSAGES.toastFailedToSignContract));
    } finally {
      setIsSigning(false);
    }
  };

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    try {
      const response = await investorContractsApi.downloadPdf(contract.id);
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Contract_${contract.contract_number}.pdf`;
      link.click();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Failed to download the contract PDF. Please try again in a moment."));
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={fullyExecuted ? "Executed Lease Agreement" : signerRole === "agency" ? "Sign as Agency Representative" : "Sign Lease Agreement"}
      subtitle={`Contract #${contract.contract_number}`}
      size="lg"
      bodyClassName="p-6"
    >
      <div className="space-y-6">
        {/* Contract Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)]">
          <div>
            <p className="text-xs font-semibold text-[var(--color-ink-muted)] uppercase mb-1">Vehicle</p>
            <p className="text-sm font-medium text-[var(--color-ink)]">
              {vehiclePlate || contract.vehicle_plate || "N/A"}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--color-ink-muted)] uppercase mb-1">Lease Rate</p>
            <p className="text-sm font-medium text-[var(--color-ink)]">KES {Number(contract.lease_rate).toLocaleString()} / {contract.lease_rate_type}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--color-ink-muted)] uppercase mb-1">Duration</p>
            <p className="text-sm font-medium text-[var(--color-ink)]">{contract.duration_months ? `${contract.duration_months} Month(s)` : 'Per Active Rental Day'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--color-ink-muted)] uppercase mb-1">
              {signerRole === "agency" ? "Investor Status" : "Agency Status"}
            </p>
            <div className="flex items-center gap-1.5">
              {signerRole === "agency" ? (
                contract.signed_by_investor ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle size={12} aria-hidden="true" /> Signed by Investor
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                    <AlertCircle size={12} aria-hidden="true" /> Pending Investor
                  </span>
                )
              ) : (
                contract.signed_by_agency ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle size={12} aria-hidden="true" /> Signed by Agency
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                    <AlertCircle size={12} aria-hidden="true" /> Pending Agency
                  </span>
                )
              )}
            </div>
          </div>
        </div>

        {/* ✅ View PDF Button (Bulletproof URL) */}
        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={isDownloading}
          className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--color-primary)] bg-[var(--color-primary)]/10 hover:bg-[var(--color-primary)]/20 transition-all border border-[var(--color-primary)]/20"
        >
          {isDownloading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
          {isDownloading ? "Preparing PDF..." : "Download Contract PDF"}
        </button>

        {fullyExecuted ? (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
            <CheckCircle size={22} weight="fill" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold">Contract fully executed</p>
              <p className="text-xs mt-0.5">Both the agency and investor have signed this agreement.</p>
            </div>
          </div>
        ) : (
          <>
            {/* Signature Pad */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-[var(--color-ink)] flex items-center gap-2">
                  <PenLine size={16} className="text-[var(--color-primary)]" aria-hidden="true" />
                  {signerRole === "agency" ? "Agency Representative Signature" : "Your Electronic Signature"}
                </h4>
                <button
                  type="button"
                  onClick={handleClear}
                  className="flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors active:scale-95"
                  title="Clear signature"
                >
                  <Eraser size={12} aria-hidden="true" /> Clear
                </button>
              </div>

              <div className="border-2 border-dashed border-[var(--color-surface-border)] rounded-xl overflow-hidden bg-white">
                <SignaturePad ref={signatureRef} />
              </div>
              <p className="text-xs text-[var(--color-ink-subtle)] mt-1.5 text-center">
                Please draw your signature in the box above.
              </p>
            </div>

            {/* Agreement Checkbox */}
            <label className="flex items-start gap-3 p-3 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={isAgreed}
                onChange={(e) => setIsAgreed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[var(--color-surface-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]/20"
              />
              <span className="text-xs text-[var(--color-ink)] leading-relaxed">
                {signerRole === "agency"
                  ? "By checking this box and signing above, I confirm that I am an authorized representative of the agency and legally bind the agency to the terms of this lease agreement."
                  : "By checking this box and signing above, I acknowledge that I have read, understood, and agree to be legally bound by the terms of this lease agreement."}
              </span>
            </label>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--color-ink)] bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-hover)]/80 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSign}
                disabled={isSigning || !isAgreed}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSigning ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <CheckCircle size={18} aria-hidden="true" />}
                {isSigning ? "Securing Signature..." : "Sign Contract"}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
