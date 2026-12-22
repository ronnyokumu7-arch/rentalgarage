"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import { brand } from "@/lib/brand";

import { usePublicContract } from "@/components/contracts/public/hooks/usePublicContract";
import PublicContractCompanyHeader from "@/components/contracts/public/PublicContractCompanyHeader";
import PublicContractDetails from "@/components/contracts/public/PublicContractDetails";
import PublicContractTermsSection from "@/components/contracts/public/PublicContractTermsSection";
import PublicContractSignTab from "@/components/contracts/public/PublicContractSignTab";
import PublicContractStatusBanner, { type ContractSigningStage } from "@/components/contracts/public/PublicContractStatusBanner";
import ContractLoadingState from "@/components/ui/ContractLoadingState";
import ContractErrorState from "@/components/ui/ContractErrorState";

const DEFAULT_HANDOVER_ITEMS = [
  "Spare tyre",
  "Jack and wheel spanner",
  "Warning triangle",
  "First-aid kit",
  "Radio / Bluetooth",
  "Catalytic converter",
];

const formatDate = (dateStr: string) => {
  if (!dateStr) return "—";
  return new Date(dateStr)
    .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    .replace(/ /g, ", ");
};

export default function PublicContractViewPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const portalToken = searchParams.get("portal");
  const token = params.token as string;
  
  const { 
    contract, 
    loading: contractLoading, 
    error, 
    signed, 
    signContract, 
    submitHandover,
    downloadPdf,
    isDownloadingPdf
  } = usePublicContract(token);

  // Right after the handover is signed, take the client straight to step 2 so
  // the handover's own signature isn't mistaken for signing the contract.
  const signSectionRef = useRef<HTMLDivElement>(null);
  const scrollToSignature = () =>
    signSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const handoverDone = Boolean(contract?.handover_signed_at);
  const handoverWasDone = useRef<boolean | null>(null);
  useEffect(() => {
    if (!contract) return;
    if (handoverWasDone.current === false && handoverDone && !signed) {
      requestAnimationFrame(scrollToSignature);
    }
    handoverWasDone.current = handoverDone;
  }, [contract, handoverDone, signed]);

  if (contractLoading) return <ContractLoadingState message="Loading contract..." />;
  if (error || !contract) return <ContractErrorState message={error || "Contract not found"} />;

  const tenant = {
    company_name: contract.tenant_name || "Rental Company",
    logo_url: contract.tenant_logo_url || "",
    business_location: contract.tenant_address || "",
    phone: contract.tenant_phone || "",
    email: contract.tenant_email || "",
  };

  // ✅ NEW: 3-State Execution Logic
  const isHandoverSigned = !!contract.handover_signed_at;
  const handoverItems = contract.handover_items?.length
    ? contract.handover_items
    : DEFAULT_HANDOVER_ITEMS;
  const requiresHandover = handoverItems.length > 0;
  
  const stage: ContractSigningStage = signed
    ? requiresHandover && !isHandoverSigned ? "legacy" : "done"
    : requiresHandover && !isHandoverSigned ? "handover" : "sign";
  const canPayNow = Boolean(contract.invoice_token)
    && contract.invoice_status !== "paid"
    && contract.invoice_status !== "void";

  return (
    <div 
      className="min-h-screen py-6 sm:py-12 px-3 sm:px-6 lg:px-8 force-light"
      style={{
        backgroundColor: brand.colors.light.bg,
        paddingBottom: canPayNow ? "calc(env(safe-area-inset-bottom, 0px) + 8rem)" : undefined,
      }}
    >
      <div className="max-w-4xl mx-auto">

        {portalToken && <a href={`/portal/${portalToken}`} className="mb-4 inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50">← Back to your client portal</a>}
        
        {/* ✅ Main document card */}
        <div 
          className="rounded-xl sm:rounded-2xl overflow-hidden"
          style={{
            backgroundColor: brand.colors.light.surface,
            border: `1px solid ${brand.colors.light.surfaceBorder}`,
            boxShadow: brand.colors.shadows.xl,
          }}
        >
          {/* ✅ Letterhead is now the top of the document */}
          <PublicContractCompanyHeader tenant={tenant} />

          <PublicContractStatusBanner
            stage={stage}
            onDownload={downloadPdf}
            isDownloading={isDownloadingPdf}
            onGoToSignature={scrollToSignature}
          />

          <PublicContractDetails contract={contract} />
          
          {/* ✅ WIRED: Pass all dynamic terms and policies from the backend */}
          <PublicContractTermsSection 
            key={token}
            contractTerms={contract.contract_terms}
            effectivePolicies={contract.effective_policies}
            handoverItems={handoverItems}
            initialHandoverChecklist={contract.handover_checklist}
            isHandoverSigned={isHandoverSigned}
            isContractSigned={signed}
            onSubmitHandover={submitHandover}
          />
          
          {!signed && (!requiresHandover || isHandoverSigned) && (
            <div ref={signSectionRef} className="scroll-mt-4">
              <PublicContractSignTab 
                contract={contract}
                onSign={signContract}
                isSigned={signed}
              />
            </div>
          )}

        </div>

        <div className="mt-6 sm:mt-8 text-center">
          <p 
            className="text-xs"
            style={{ color: brand.colors.ink.faint }}
          >
            Secured by Rental Garage • Contract generated on {formatDate(contract.created_at)}
          </p>
        </div>
      </div>
      {canPayNow && (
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
                Have you settled your invoice yet?
              </p>
              <p className="mt-0.5 text-xs" style={{ color: brand.colors.ink.muted }}>
                Pay any remaining balance securely.
              </p>
            </div>
            <a
              href={`/invoice/${contract.invoice_token}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 sm:w-auto"
              style={{
                background: brand.colors.primaryGradient,
                boxShadow: `0 8px 18px ${brand.colors.primaryGlow}`,
              }}
            >
              Pay Now <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
