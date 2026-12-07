"use client";

import { useParams, useSearchParams } from "next/navigation";
import { FileText, CheckCircle as CheckCircle2, Download, CircleNotch as Loader2, ArrowUpRight } from "@phosphor-icons/react/ssr";
import { brand } from "@/lib/brand";

import { usePublicContract } from "@/components/contracts/public/hooks/usePublicContract";
import PublicContractCompanyHeader from "@/components/contracts/public/PublicContractCompanyHeader";
import PublicContractDetails from "@/components/contracts/public/PublicContractDetails";
import PublicContractTermsSection from "@/components/contracts/public/PublicContractTermsSection";
import PublicContractSignTab from "@/components/contracts/public/PublicContractSignTab";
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
  
  const fullyExecuted = signed && (!requiresHandover || isHandoverSigned);
  const pendingHandover = signed && requiresHandover && !isHandoverSigned;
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

          {/* ✅ Status Banner: 3 States (Green = Fully Executed, Amber = Pending Handover, Blue = Pending Terms) */}
          <div 
            className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b"
            style={{
              backgroundColor: fullyExecuted ? brand.colors.success.bg : pendingHandover ? brand.colors.warning.bg : brand.colors.info.bg,
              borderColor: fullyExecuted ? brand.colors.success.border : pendingHandover ? brand.colors.warning.border : brand.colors.info.border,
            }}
          >
            <div className="flex items-center gap-3">
              {fullyExecuted ? (
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: brand.colors.success.bg }}
                >
                  <CheckCircle2 className="h-5 w-5" style={{ color: brand.colors.success.main }} aria-hidden="true" />
                </div>
              ) : (
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: pendingHandover ? brand.colors.warning.bg : brand.colors.info.bg }}
                >
                  <FileText className="h-5 w-5" style={{ color: pendingHandover ? brand.colors.warning.main : brand.colors.info.main }} aria-hidden="true" />
                </div>
              )}
              <div>
                <h3 
                  className="text-sm font-bold"
                  style={{ color: fullyExecuted ? brand.colors.success.text : pendingHandover ? brand.colors.warning.text : brand.colors.info.text }}
                >
                  {fullyExecuted ? "Contract Fully Executed"
                   : pendingHandover ? "Pending Handover Signature"
                   : "Vehicle Rental Contract"}
                </h3>
                <p 
                  className="text-xs"
                  style={{ color: fullyExecuted ? brand.colors.success.text : pendingHandover ? brand.colors.warning.text : brand.colors.info.text }}
                >
                  {fullyExecuted ? "All required signatures are complete."
                   : pendingHandover ? "Terms signed — please confirm the vehicle handover checklist below."
                   : "Review the contract and sign to proceed"}
                </p>
              </div>
            </div>
            
            <button
              onClick={downloadPdf}
              disabled={isDownloadingPdf}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-lg
                        text-xs font-semibold transition-all shrink-0
                        disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                backgroundColor: brand.colors.light.surface,
                border: `1px solid ${brand.colors.light.surfaceBorder}`,
                color: brand.colors.ink.muted,
                boxShadow: brand.colors.shadows.sm,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = brand.colors.light.surfaceHover;
                e.currentTarget.style.borderColor = brand.colors.light.surfaceBorderStrong;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = brand.colors.light.surface;
                e.currentTarget.style.borderColor = brand.colors.light.surfaceBorder;
              }}
            >
              {isDownloadingPdf ? (
                <>
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Generating PDF...
                </>
              ) : (
                <>
                  <Download size={14} aria-hidden="true" /> Download Contract
                </>
              )}
            </button>
          </div>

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
            <PublicContractSignTab 
              contract={contract}
              onSign={signContract}
              isSigned={signed}
            />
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
