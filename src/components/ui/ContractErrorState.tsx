// src/components/ui/ContractErrorState.tsx
"use client";

import { WarningCircle as AlertCircle } from "@phosphor-icons/react/ssr";

interface Props {
  message?: string;
}

export default function ContractErrorState({ message = "Contract not found or expired." }: Props) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg p-4 sm:p-6">
      <div className="max-w-md w-full bg-surface rounded-ui shadow-sm border border-surface-border p-6 sm:p-8 text-center">
        <div className="w-14 h-14 sm:w-16 sm:h-16 bg-danger-bg rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="h-7 w-7 sm:h-8 sm:w-8 text-danger" aria-hidden="true" />
        </div>
        <h1 className="text-lg sm:text-xl font-bold text-ink-primary mb-2">Contract Unavailable</h1>
        <p className="text-ink-muted text-xs sm:text-sm mb-6">{message}</p>
        <p className="text-xs text-ink-subtle">Please contact the rental agency for a new link.</p>
      </div>
    </div>
  );
}
