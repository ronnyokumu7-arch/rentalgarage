"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useRef, useEffect } from "react";
import { useParams } from "next/navigation";
import { FileText, CheckCircle, WarningCircle as AlertCircle, CircleNotch as Loader2, PencilLine as PenLine, ArrowCounterClockwise as RotateCcw, Download, Envelope as Mail, Phone } from "@phosphor-icons/react/ssr";
import { investorContractsApi } from "@/lib/api/investorContracts";
import { env } from "@/lib/env";
import toast from "@/lib/notifications";
import SignaturePad, { type SignaturePadRef } from "@/components/public-docs/SignaturePad";

export default function PublicContractSigningPage() {
  const params = useParams();
  const token = params.token as string;

  const signaturePadRef = useRef<SignaturePadRef>(null);
  
  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [agreed, setAgreed] = useState(false);
  useEffect(() => {
    const fetchContract = async () => {
      try {
        const data = await investorContractsApi.getPublic(token);
        setContract(data);
      } catch (error: any) {
        toast.error(error.response?.data?.detail || APP_MESSAGES.toastInvalidOrExpiredContractLink);
      } finally {
        setLoading(false);
      }
    };
    if (!token) return;

    fetchContract();
    const intervalId = window.setInterval(async () => {
      try {
        const data = await investorContractsApi.getPublic(token);
        setContract(data);
      } catch {
        // Keep the currently rendered contract if a background refresh fails.
      }
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, [token]);

  const handleClear = () => { 
    signaturePadRef.current?.clear();
    setIsEmpty(true); 
  };

  const handleSign = async () => {
    if (isEmpty || !agreed) {
      toast.error(APP_MESSAGES.toastPleaseDrawYourSignatureAndAgreeToTheTerms);
      return;
    }
    setSigning(true);
    try {
      const signatureDataUrl = signaturePadRef.current?.getSignature();
      if (!signatureDataUrl) throw new Error("Failed to capture signature");

      await investorContractsApi.signByToken(token, { signature: signatureDataUrl, signer_role: "investor" });
      toast.success(APP_MESSAGES.contractSigned);
      
      const updated = await investorContractsApi.getPublic(token);
      setContract(updated);
      handleClear();
      setAgreed(false);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToSignContract);
    } finally {
      setSigning(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-surface)]">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)]" aria-hidden="true" />
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-surface)] p-4 text-center">
        <AlertCircle className="w-12 h-12 text-[var(--color-danger)] mx-auto mb-4" aria-hidden="true" />
        <h1 className="text-xl font-bold mb-2 text-[var(--color-ink-primary)]">Invalid or Expired Link</h1>
        <p className="text-sm text-[var(--color-ink-muted)]">Please contact the agency for a new contract link.</p>
      </div>
    );
  }

  if (contract.signed_by_investor) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-surface)] p-4">
        <div className="bg-white border border-[var(--color-surface-border)] rounded-2xl shadow-xl p-8 max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-emerald-500" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold mb-2 text-[var(--color-ink-primary)]">
              {contract.signed_by_agency ? "Contract Fully Executed" : "Signature Received"}
            </h1>
            <p className="text-[var(--color-ink-muted)]">
              {contract.signed_by_agency
                ? <>You have successfully signed contract <strong>{contract.contract_number}</strong>.</>
                : <>Your signature for contract <strong>{contract.contract_number}</strong> is saved. The agency's signature is still pending.</>}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <a 
              href={`${env.NEXT_PUBLIC_API_URL}/investor-contracts/public/${token}/pdf`}
              target="_blank" 
              className="w-full px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all flex items-center justify-center gap-2"
            >
              <Download size={16} aria-hidden="true" /> Download Signed PDF
            </a>
            <button 
              onClick={() => window.close()} 
              className="w-full px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--color-ink)] bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-hover)]/80 transition-all"
            >
              Close Window
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-surface)] py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        
        {/* ✅ Card 1: Premium Letterhead + Key Details */}
        <div className="bg-white border border-[var(--color-surface-border)] rounded-2xl shadow-sm overflow-hidden">
          {/* Letterhead: Agency Left, Contract Meta Right */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 p-6 border-b border-[var(--color-surface-border)]">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-14 h-14 rounded-xl bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)] shrink-0">
                {contract.tenant_logo_url ? (
                  <img
                    src={contract.tenant_logo_url}
                    alt={`${contract.tenant_name || "Agency"} logo`}
                    className="h-full w-full rounded-xl bg-white object-contain p-1"
                  />
                ) : (
                  <FileText size={24} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-bold tracking-tight text-[var(--color-ink-primary)]">
                  {contract.tenant_name || "Rental Agency"}
                </h1>
                <p className="text-xs text-[var(--color-ink-muted)] mt-1">Investor Lease Agreement</p>
                {(contract.tenant_phone || contract.tenant_email || contract.tenant_address) && (
                  <div className="mt-2 space-y-1">
                    {contract.tenant_phone && (
                      <a
                        href={`tel:${contract.tenant_phone}`}
                        className="flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-primary)]"
                      >
                        <Phone size={12} aria-hidden="true" /> {contract.tenant_phone}
                      </a>
                    )}
                    {contract.tenant_email && (
                      <a
                        href={`mailto:${contract.tenant_email}`}
                        className="flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-primary)]"
                      >
                        <Mail size={12} aria-hidden="true" /> {contract.tenant_email}
                      </a>
                    )}
                    {contract.tenant_address && (
                      <p className="text-xs text-[var(--color-ink-muted)]">{contract.tenant_address}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-xl font-bold uppercase tracking-[0.14em] text-[var(--color-ink-primary)]">
                Contract
              </p>
              <p className="mt-1 text-xs font-mono text-[var(--color-ink-muted)]">
                {contract.contract_number}
              </p>
            </div>
          </div>

          {/* Body: Key Details Grid */}
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-semibold text-[var(--color-ink-muted)] uppercase mb-1">Investor</p>
                <p className="font-medium text-[var(--color-ink-primary)]">{contract.investor_name}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--color-ink-muted)] uppercase mb-1">Vehicle</p>
                <p className="font-medium text-[var(--color-ink-primary)]">{contract.vehicle_details}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--color-ink-muted)] uppercase mb-1">Lease Rate</p>
                <p className="font-medium text-[var(--color-ink-primary)]">
                  KES {Number(contract.lease_rate).toLocaleString()} / {contract.lease_rate_type}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--color-ink-muted)] uppercase mb-1">Duration</p>
                <p className="font-medium text-[var(--color-ink-primary)]">
                  {contract.duration_months ? `${contract.duration_months} Month(s)` : 'Per Active Rental Day'}
                </p>
              </div>
            </div>
            
            <a 
              href={`${env.NEXT_PUBLIC_API_URL}/investor-contracts/public/${token}/pdf`}
              target="_blank" 
              className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-primary)] hover:underline transition-colors"
            >
              <Download size={14} aria-hidden="true" /> View / Download Contract PDF
            </a>
          </div>
        </div>

        {contract.is_archived ? (
          <div className="bg-white border border-amber-300 rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-[var(--color-ink-primary)]">Archived Agreement</h2>
            <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
              This contract is retained for reference and can no longer be signed. Use the PDF link above to view or download it.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[var(--color-surface-border)] rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold flex items-center gap-2 text-[var(--color-ink-primary)]">
              <PenLine size={18} className="text-[var(--color-primary)]" aria-hidden="true" /> Investor Signature
            </h2>

            <div className="relative mb-2">
              <SignaturePad
                ref={signaturePadRef}
                onChange={(hasSignature) => setIsEmpty(!hasSignature)}
              />
              <button
                type="button"
                onClick={handleClear}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-[var(--color-surface-hover)] hover:bg-red-500/10 text-[var(--color-ink-muted)] hover:text-red-500 transition-colors"
              >
                <RotateCcw size={16} aria-hidden="true" />
              </button>
            </div>

            {isEmpty && (
              <p className="text-xs text-[var(--color-ink-subtle)] text-center -mt-2">
                Please draw your signature in the box above.
              </p>
            )}

            <label className="flex items-start gap-3 p-3 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] cursor-pointer transition-colors hover:bg-[var(--color-surface-hover)]/80">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[var(--color-surface-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]/20"
              />
              <span className="text-xs text-[var(--color-ink)] leading-relaxed">
                By checking this box and signing above, I acknowledge that I have read, understood, and agree to be legally bound by the terms of this lease agreement.
              </span>
            </label>

            <button
              onClick={handleSign}
              disabled={signing || isEmpty || !agreed}
              className="w-full px-4 py-3 rounded-xl text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {signing ? (
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle size={18} aria-hidden="true" />
              )}
              {signing ? "Securing Signature..." : "Sign Contract"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
