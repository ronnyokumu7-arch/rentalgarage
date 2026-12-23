// src/components/financials/overview/InvoiceStatusWidget.tsx
// Collection ring + paid / pending / overdue rows; the twin of Contract Health.
import { Receipt, CheckCircle, Clock, Warning, TrendUp, TrendDown, Minus } from "@phosphor-icons/react/ssr";
import type { InvoiceStatusSummary } from "@/hooks/financials/useFinancialOverview";
import SectionCard from "@/components/ui/SectionCard";
import StatusBadge from "@/components/ui/StatusBadge";
import type { StatusInfo } from "@/lib/status";
import SegmentedRing from "./SegmentedRing";
import BreakdownRow, { BreakdownFooter } from "./BreakdownRow";

interface Props {
  data: InvoiceStatusSummary;
}

function collectionOf(rate: number): StatusInfo & { message: string } {
  if (rate >= 70) return { label: "Healthy", tone: "success", message: "Collections on track" };
  if (rate >= 40) return { label: "Moderate", tone: "warning", message: "Collections improving" };
  return { label: "Needs attention", tone: "danger", message: "Review unpaid invoices" };
}

export default function InvoiceStatusWidget({ data }: Props) {
  const collection = collectionOf(data.collection_rate);
  const total = data.paid_count + data.pending_count + data.overdue_count;
  const FooterIcon = collection.tone === "success" ? TrendUp : collection.tone === "warning" ? Minus : TrendDown;
  const footerTone =
    collection.tone === "success"
      ? "text-success-text"
      : collection.tone === "warning"
        ? "text-warning-text"
        : "text-danger-text";

  return (
    <SectionCard
      title="Invoice Status"
      subtitle="Real-time invoice health"
      icon={Receipt}
      actions={<StatusBadge label={collection.label} tone={collection.tone} size="sm" />}
      className="h-full"
    >
      <SegmentedRing
        value={`${data.collection_rate}%`}
        label="Collected"
        segments={[
          { tone: "success", percentage: data.paid_percentage },
          { tone: "warning", percentage: data.pending_percentage },
          { tone: "danger", percentage: data.overdue_percentage },
        ]}
      />

      <div className="mt-5 space-y-2">
        <BreakdownRow
          tone="success"
          icon={CheckCircle}
          label="Paid"
          count={data.paid_count}
          percentage={data.paid_percentage}
        />
        <BreakdownRow
          tone="warning"
          icon={Clock}
          label="Pending"
          count={data.pending_count}
          percentage={data.pending_percentage}
        />
        <BreakdownRow
          tone="danger"
          icon={Warning}
          label="Overdue"
          count={data.overdue_count}
          percentage={data.overdue_percentage}
        />
      </div>

      <BreakdownFooter
        icon={<FooterIcon size={14} className={`${footerTone} flex-shrink-0`} aria-hidden="true" />}
        message={collection.message}
        total={`${total} ${total === 1 ? "invoice" : "invoices"}`}
      />
    </SectionCard>
  );
}
