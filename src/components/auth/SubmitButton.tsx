// src/components/auth/SubmitButton.tsx
import type { ReactNode } from "react";
import Spinner from "@/components/ui/Spinner";

interface SubmitButtonProps {
  loading: boolean;
  loadingLabel: string;
  disabled?: boolean;
  children: ReactNode;
}

export default function SubmitButton({ loading, loadingLabel, disabled, children }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      aria-busy={loading}
      className="btn-primary w-full py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
    >
      {loading ? (
        <>
          <Spinner size="sm" color="white" />
          {loadingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}
