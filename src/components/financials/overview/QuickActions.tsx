// src/components/financials/overview/QuickActions.tsx
import { Plus, CreditCard, FileText, CaretRight as ChevronRight } from "@phosphor-icons/react/ssr";

interface QuickActionsProps {
  onOpenCreateQuotation: () => void;
  onOpenRecordPayment: () => void;
  onOpenGenerateContract: () => void;
}

export default function QuickActions({
  onOpenCreateQuotation,
  onOpenRecordPayment,
  onOpenGenerateContract,
}: QuickActionsProps) {
  const actions = [
    {
      icon: Plus,
      label: "Create Quotation",
      description: "Prepare and share a client offer",
      onClick: onOpenCreateQuotation,
      color: "text-success-text bg-success-bg border-success-border",
    },
    {
      icon: CreditCard,
      label: "Record Payment",
      description: "Log offline transactions",
      onClick: onOpenRecordPayment,
      color: "text-info-text bg-info-bg border-info-border",
    },
    {
      icon: FileText,
      label: "Generate Contract",
      description: "Create rental agreement",
      onClick: onOpenGenerateContract,
      color: "text-primary bg-primary/10 border-primary/20",
    },
  ];

  return (
    <div className="space-y-2">
      {actions.map((action, index) => {
        const Icon = action.icon;
        return (
          <button
            key={index}
            type="button"
            onClick={action.onClick}
            className="group w-full flex items-center gap-3 p-3 rounded-ui bg-surface border border-surface-border cursor-pointer text-left transition-[box-shadow,border-color] duration-200 hover:border-primary/30 hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            {/* Icon with gradient background matching Activity Feed style */}
            <div className={`flex-shrink-0 w-9 h-9 rounded-ui flex items-center justify-center border ${action.color}`}>
              <Icon size={18} aria-hidden="true" />
            </div>

            {/* Text content */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-ink-primary">{action.label}</p>
              <p className="text-xs text-[var(--color-ink-muted)] truncate">{action.description}</p>
            </div>

            {/* Chevron indicator matching Activity Feed */}
            <ChevronRight
              size={14}
              className="text-ink-subtle group-hover:text-primary group-hover:translate-x-0.5 transition-[color,translate] duration-200 flex-shrink-0"
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
