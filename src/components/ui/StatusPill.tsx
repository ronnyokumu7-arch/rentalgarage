// src/components/ui/StatusPill.tsx
import type { Icon } from "@phosphor-icons/react";

interface StatusPillProps {
  label: string;
  icon: Icon;
  className?: string;
  title?: string;
}

/** Consistent compact status treatment for dense tables and lists. */
export default function StatusPill({ label, icon: IconComponent, className = "", title }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${className}`}
      title={title}
    >
      <IconComponent size={12} weight="bold" aria-hidden="true" />
      {label}
    </span>
  );
}
