// src/hooks/public-docs/useContractCheck.ts
// The public agreement check page: load the versions, check a printed seal code,
// and download the original for a genuine code.
"use client";

import { useCallback, useEffect, useState } from "react";
import { contractsApi, type PublicContractCheck, type PublicSealMatch } from "@/lib/api/contracts";
import { getApiErrorMessage } from "@/lib/api-error";

export function useContractCheck(token: string) {
  const [check, setCheck] = useState<PublicContractCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<PublicSealMatch | null>(null);
  const [checking, setChecking] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setLoading(true);
    contractsApi
      .publicCheck(token, { skipToast: true })
      .then((data) => live && (setCheck(data), setError(null)))
      .catch((err: unknown) => live && setError(getApiErrorMessage(err, "We couldn't find this agreement.")))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [token]);

  const verify = useCallback(
    async (code: string) => {
      setChecking(true);
      setDownloadError(null);
      try {
        setResult(await contractsApi.publicVerifySeal(token, code));
      } catch (err: unknown) {
        setResult(null);
        setDownloadError(getApiErrorMessage(err, "We couldn't check that code just now. Please try again."));
      } finally {
        setChecking(false);
      }
    },
    [token]
  );

  const downloadOriginal = useCallback(
    async (code: string) => {
      if (!check || !result?.matched) return;
      setDownloading(true);
      setDownloadError(null);
      try {
        const blob = await contractsApi.publicOriginalPdf(token, code);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${check.contract_number}-v${result.version}-original.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      } catch {
        setDownloadError("We couldn't open the original just now. Please try again in a moment.");
      } finally {
        setDownloading(false);
      }
    },
    [check, result, token]
  );

  return { check, error, loading, result, checking, verify, downloading, downloadError, downloadOriginal };
}
