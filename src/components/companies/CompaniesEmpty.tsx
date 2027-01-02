// src/components/companies/CompaniesEmpty.tsx
// What the Corporate list shows when there are no rows: loading, failed, none yet, or nothing matches.
import { Buildings, CircleNotch, Plus, WarningCircle } from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import type { CompaniesList } from "@/hooks/companies/useCompaniesList";

export default function CompaniesEmpty({ list, onAddCompany }: { list: CompaniesList; onAddCompany: () => void }) {
  if (list.loading) {
    return (
      <div className="flex items-center justify-center gap-2 p-12 text-ink-muted">
        <CircleNotch className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading companies...
      </div>
    );
  }
  if (list.failed) {
    return (
      <EmptyState
        icon={WarningCircle}
        title="We couldn't load your companies"
        description="Check your connection and try again."
        action={
          <Button variant="secondary" onClick={() => void list.reload()}>
            Try again
          </Button>
        }
      />
    );
  }
  if (list.isEmpty && !list.search && !list.filter) {
    return (
      <EmptyState
        icon={Buildings}
        title="No companies yet"
        description="Add a company, collect its documents and link the staff who drive for it."
        action={
          <Button icon={Plus} onClick={onAddCompany}>
            Add a company
          </Button>
        }
      />
    );
  }
  return (
    <EmptyState
      icon={Buildings}
      title={list.archived && !list.search ? "No archived companies" : "No companies found"}
      description={list.archived && !list.search ? undefined : "Try another search or filter."}
    />
  );
}
