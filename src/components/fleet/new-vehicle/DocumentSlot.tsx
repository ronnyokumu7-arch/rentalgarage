// src/components/fleet/new-vehicle/DocumentSlot.tsx
// One document box in the add-car form: tap to choose a photo or PDF (phones offer
// the camera), shows the chosen file, and lets it be removed or swapped.
"use client";

import { useId } from "react";
import type { Icon } from "@phosphor-icons/react";
import { CheckCircle, UploadSimple, X } from "@phosphor-icons/react";

interface Props {
  title: string;
  description: string;
  icon: Icon;
  file: File | null;
  onChange: (file: File | null) => void;
  /** Already uploaded to the saved car (after a part-finished save). */
  uploaded?: boolean;
  optional?: boolean;
}

function fileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DocumentSlot({ title, description, icon: IconCmp, file, onChange, uploaded, optional }: Props) {
  const inputId = useId();
  const chosen = Boolean(file);

  return (
    <div
      className={`relative flex items-center gap-3 rounded-ui border p-3 transition-colors ${
        chosen || uploaded
          ? "border-success-border bg-success-bg/40"
          : "border-dashed border-surface-border-strong bg-surface hover:border-primary hover:bg-primary-subtle/40"
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-ui ${
          chosen || uploaded ? "bg-success-bg text-success-text" : "bg-surface-sunken text-ink-muted"
        }`}
      >
        {chosen || uploaded ? (
          <CheckCircle size={20} weight="fill" aria-hidden="true" />
        ) : (
          <IconCmp size={20} aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink-primary">{title}</p>
        <p className="truncate text-xs text-ink-muted">
          {file
            ? `${file.name} · ${fileSize(file.size)}`
            : uploaded
              ? "Uploaded"
              : optional
                ? `Optional · ${description}`
                : description}
        </p>
      </div>

      {file ? (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="relative z-10 rounded-ui p-2 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
          aria-label={`Remove ${title}`}
        >
          <X size={16} aria-hidden="true" />
        </button>
      ) : (
        <span className="flex items-center gap-1 text-xs font-semibold text-primary">
          <UploadSimple size={14} weight="bold" aria-hidden="true" />
          {uploaded ? "Replace" : "Add"}
        </span>
      )}

      {/* The whole box opens the picker; the remove button sits above it. */}
      <label htmlFor={inputId} className="absolute inset-0 cursor-pointer rounded-ui">
        <span className="sr-only">Choose {title}</span>
      </label>
      <input
        id={inputId}
        type="file"
        accept="image/*,application/pdf"
        className="sr-only"
        onChange={(e) => {
          onChange(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
    </div>
  );
}
