// src/components/my-profile/EditDetailsButton.tsx
// The single pen button on a details card, with a small tooltip on hover/focus.
"use client";

import { PencilSimple } from "@phosphor-icons/react";

export default function EditDetailsButton({
  label = "Edit your details",
  onClick,
}: {
  label?: string;
  onClick: () => void;
}) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className="flex h-9 w-9 items-center justify-center rounded-ui border border-surface-border text-ink-muted transition-colors hover:border-primary hover:bg-primary-subtle hover:text-primary focus-visible:border-primary focus-visible:text-primary"
      >
        <PencilSimple size={16} weight="bold" aria-hidden="true" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full z-10 mt-2 whitespace-nowrap rounded-ui bg-ink-primary px-2.5 py-1 text-xs font-semibold text-surface opacity-0 shadow-card transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}
