// src/hooks/useFormSubmission.ts
// Runs an async form action and exposes its loading state and the server's
// own error message / field errors (StandardResponse contract).
"use client";

import { useCallback, useRef, useState } from "react";
import type { AxiosError } from "axios";
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/api-error";

const OFFLINE_MESSAGE = "We couldn't reach the server. Check your connection and try again.";

export function useFormSubmission() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const busy = useRef(false);

  const clearErrors = useCallback(() => {
    setError(null);
    setFieldErrors({});
  }, []);

  /** Returns true if the action succeeded. Ignores double submits. */
  const run = useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      if (busy.current) return false;
      busy.current = true;
      setSubmitting(true);
      clearErrors();
      try {
        await action();
        return true;
      } catch (err) {
        const hasResponse = Boolean((err as AxiosError)?.response);
        setError(hasResponse ? getApiErrorMessage(err) : OFFLINE_MESSAGE);
        setFieldErrors(getApiFieldErrors(err) ?? {});
        return false;
      } finally {
        busy.current = false;
        setSubmitting(false);
      }
    },
    [clearErrors],
  );

  return { submitting, error, fieldErrors, run, clearErrors, setError };
}
