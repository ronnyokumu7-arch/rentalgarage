// src/components/contracts/public/PublicContractStatusBanner.tsx
"use client";

import {
  FileText,
  CheckCircle as CheckCircle2,
  Download,
  CircleNotch as Loader2,
  ArrowDown,
} from "@phosphor-icons/react/ssr";
import { brand } from "@/lib/brand";

/**
 * Where the client is in the two-signature flow:
 *  - "handover": step 1 of 2, sign the vehicle handover checklist
 *  - "sign":     step 2 of 2, handover done, contract still unsigned
 *  - "done":     both signatures complete
 *  - "legacy":   older contracts signed before the handover step existed
 */
export type ContractSigningStage = "handover" | "sign" | "done" | "legacy";

const COPY: Record<ContractSigningStage, { title: string; body: string }> = {
  handover: {
    title: "Step 1 of 2: Vehicle handover",
    body: "Check the vehicle and sign the handover checklist. After that you'll sign the contract.",
  },
  sign: {
    title: "Step 2 of 2: Sign the contract",
    body: "Your handover is recorded. Your rental is not confirmed until you sign the contract below.",
  },
  done: {
    title: "Contract fully signed",
    body: "All required signatures are complete.",
  },
  legacy: {
    title: "Pending handover signature",
    body: "Terms signed. Please confirm the vehicle handover checklist below.",
  },
};

const TONE = {
  handover: brand.colors.info,
  sign: brand.colors.warning,
  done: brand.colors.success,
  legacy: brand.colors.warning,
} as const;

interface Props {
  stage: ContractSigningStage;
  onDownload: () => void;
  isDownloading: boolean;
  onGoToSignature: () => void;
}

export default function PublicContractStatusBanner({ stage, onDownload, isDownloading, onGoToSignature }: Props) {
  const tone = TONE[stage];
  const { title, body } = COPY[stage];
  const Icon = stage === "done" ? CheckCircle2 : FileText;

  return (
    <div
      className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b"
      style={{ backgroundColor: tone.bg, borderColor: tone.border }}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: tone.bg }}>
          <Icon className="h-5 w-5" style={{ color: tone.main }} aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-sm font-bold" style={{ color: tone.text }}>{title}</h3>
          <p className="text-xs" style={{ color: tone.text }}>{body}</p>
        </div>
      </div>

      <div className="flex w-full sm:w-auto flex-col sm:flex-row gap-2 shrink-0">
        {stage === "sign" && (
          <button
            type="button"
            onClick={onGoToSignature}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-ui text-xs font-bold text-white transition-all hover:opacity-90"
            style={{ backgroundColor: tone.main }}
          >
            <ArrowDown size={14} weight="bold" aria-hidden="true" /> Go to signature
          </button>
        )}
        <button
          type="button"
          onClick={onDownload}
          disabled={isDownloading}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-ui text-xs font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed"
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
          {isDownloading ? (
            <><Loader2 size={14} className="animate-spin" aria-hidden="true" /> Generating PDF...</>
          ) : (
            <><Download size={14} aria-hidden="true" /> Download Contract</>
          )}
        </button>
      </div>
    </div>
  );
}
