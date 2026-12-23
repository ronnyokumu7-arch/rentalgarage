// src/components/financials/overview/ContractHealthWidget.tsx
"use client";

import { FileText, CheckCircle, PaperPlaneTilt, PencilLine, TrendUp, WarningCircle } from "@phosphor-icons/react/ssr";
import { useRouter } from "next/navigation";
import type { ContractHealth } from "@/hooks/financials/useFinancialOverview";
import SectionCard from "@/components/ui/SectionCard";
import StatusBadge from "@/components/ui/StatusBadge";
import type { StatusInfo } from "@/lib/status";
import SegmentedRing from "./SegmentedRing";
import BreakdownRow, { BreakdownFooter } from "./BreakdownRow";

interface Props {
  data: ContractHealth;
}

function healthOf(signedPercentage: number): StatusInfo {
  if (signedPercentage >= 60) return { label: "Excellent", tone: "success" };
  if (signedPercentage >= 40) return { label: "Good", tone: "info" };
  if (signedPercentage >= 20) return { label: "Fair", tone: "warning" };
  return { label: "Needs attention", tone: "danger" };
}

export default function ContractHealthWidget({ data }: Props) {
  const router = useRouter();
  const openContracts = (status: string) => router.push(`/dashboard/financials?tab=contracts&status=${status}`);
  const healthy = data.signed_percentage >= 50;

  return (
    <SectionCard
      title="Contract Health"
      subtitle="Active contract distribution"
      icon={FileText}
      actions={<StatusBadge {...healthOf(data.signed_percentage)} size="sm" />}
      className="h-full"
    >
      <SegmentedRing
        value={String(data.total_active)}
        label="Active"
        segments={[
          { tone: "success", percentage: data.signed_percentage },
          { tone: "warning", percentage: data.draft_percentage },
          { tone: "info", percentage: data.sent_percentage },
        ]}
      />

      <div className="mt-5 space-y-2">
        <BreakdownRow
          tone="success"
          icon={CheckCircle}
          label="Signed"
          count={data.signed_count}
          percentage={data.signed_percentage}
          onClick={() => openContracts("signed")}
        />
        <BreakdownRow
          tone="warning"
          icon={PencilLine}
          label="Draft"
          count={data.draft_count}
          percentage={data.draft_percentage}
          onClick={() => openContracts("draft")}
        />
        <BreakdownRow
          tone="info"
          icon={PaperPlaneTilt}
          label="Sent"
          count={data.sent_count}
          percentage={data.sent_percentage}
          onClick={() => openContracts("sent")}
        />
      </div>

      <BreakdownFooter
        icon={
          healthy ? (
            <TrendUp size={14} className="text-success-text flex-shrink-0" aria-hidden="true" />
          ) : (
            <WarningCircle size={14} className="text-warning-text flex-shrink-0" aria-hidden="true" />
          )
        }
        message={healthy ? "Healthy contract pipeline" : "Improve contract closure"}
        total={`${data.total_active} active`}
      />
    </SectionCard>
  );
}
