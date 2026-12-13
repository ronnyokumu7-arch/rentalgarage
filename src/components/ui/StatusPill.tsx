import type { Icon } from "@phosphor-icons/react";

interface StatusPillProps {
  label: string;
  icon: Icon;
  className?: string;
}

/** Consistent compact status treatment for dense tables and lists. */
export default function StatusPill({ label, icon: IconComponent, className = "" }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${className}`}
    >
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current/35 bg-current/10">
        <IconComponent size={10} weight="bold" aria-hidden="true" />
      </span>
      {label}
    </span>
  );
}
