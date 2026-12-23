// src/components/partner-contract/ClauseDiff.tsx
// One section's wording change, old next to new. Shared by the agency dashboard and the partner portal.
import type { ClauseChangeAction } from "@/lib/partner-contract/types";

interface Props {
  action: ClauseChangeAction;
  oldTitle?: string | null;
  oldContent?: string | null;
  newTitle?: string | null;
  newContent?: string | null;
}

function Block({
  label,
  title,
  content,
  tone,
}: {
  label: string;
  title?: string | null;
  content?: string | null;
  tone: "old" | "new" | "gone";
}) {
  const styles = {
    old: "border-surface-border bg-surface-hover text-ink-muted",
    new: "border-primary-muted bg-primary-subtle text-ink-primary",
    gone: "border-danger-border bg-danger-bg text-danger-text",
  }[tone];
  return (
    <div className={`min-w-0 rounded-ui border px-4 py-3 ${styles}`}>
      <p className="text-2xs font-bold uppercase tracking-widest opacity-80">{label}</p>
      {title && <p className={`mt-1 text-sm font-bold ${tone === "gone" ? "line-through" : ""}`}>{title}</p>}
      {content && (
        <p
          className={`mt-1 whitespace-pre-line text-sm leading-relaxed ${tone === "gone" ? "line-through opacity-80" : ""}`}
        >
          {content}
        </p>
      )}
    </div>
  );
}

export default function ClauseDiff({ action, oldTitle, oldContent, newTitle, newContent }: Props) {
  if (action === "add") return <Block label="New section" title={newTitle} content={newContent} tone="new" />;
  if (action === "remove") return <Block label="Taken out" title={oldTitle} content={oldContent} tone="gone" />;
  return (
    <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
      <Block label="Before" title={oldTitle} content={oldContent} tone="old" />
      <Block label="After" title={newTitle} content={newContent} tone="new" />
    </div>
  );
}
