// src/components/contract-check/CheckSealForm.tsx
// "Check a printed copy": type the code printed after OFFICIAL SEAL.
"use client";

import { useState } from "react";
import { CheckCircle, DownloadSimple, WarningCircle } from "@phosphor-icons/react";
import type { PublicSealMatch } from "@/lib/api/contracts";
import { CHECK_STATUS, checkDay } from "@/lib/contract-check";

interface Props {
  result: PublicSealMatch | null;
  checking: boolean;
  downloading: boolean;
  error: string | null;
  onVerify: (code: string) => void;
  onDownload: (code: string) => void;
}

export default function CheckSealForm({ result, checking, downloading, error, onVerify, onDownload }: Props) {
  const [code, setCode] = useState("");
  const status = result?.matched && result.status ? CHECK_STATUS[result.status] : null;

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-bold text-ink-primary">Check a printed copy</h2>
        <p className="mt-0.5 text-sm text-ink-muted">
          Type the code printed after <span className="font-semibold">OFFICIAL SEAL</span> at the foot of every page.
        </p>
      </div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) onVerify(code);
        }}
      >
        <label htmlFor="seal-code" className="sr-only">
          Official seal code
        </label>
        <input
          id="seal-code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="XXXX-XXXX-XXXX"
          autoComplete="off"
          spellCheck={false}
          maxLength={20}
          className="min-w-0 flex-1 rounded-ui border border-surface-border bg-surface px-3 py-2.5 font-mono text-sm tracking-wider text-ink-primary outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={checking || !code.trim()}
          className="rounded-ui bg-primary px-4 py-2.5 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {checking ? "Checking…" : "Check"}
        </button>
      </form>

      {result && !result.matched && (
        <div className="flex items-start gap-3 rounded-ui border border-danger-border bg-danger-bg p-4" role="alert">
          <WarningCircle size={20} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-danger-text" />
          <div>
            <p className="text-sm font-bold text-danger-text">No match</p>
            <p className="mt-0.5 text-sm text-danger-text">
              This code doesn&apos;t match any signed version of this agreement. The copy may not be genuine: contact
              the agency.
            </p>
          </div>
        </div>
      )}

      {result?.matched && status && (
        <div className="space-y-3 rounded-ui border border-success-border bg-success-bg p-4" role="status">
          <div className="flex items-start gap-3">
            <CheckCircle size={20} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-success-text" />
            <div>
              <p className="text-sm font-bold text-success-text">Genuine: version {result.version}</p>
              <p className="mt-0.5 text-sm text-success-text">
                Signed {checkDay(result.signed_at)}. Status: <span className="font-bold">{status.text}</span>.{" "}
                {status.note} If the printed copy differs from the original, the original is the one that counts.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={downloading}
            onClick={() => onDownload(code)}
            className="inline-flex items-center gap-2 rounded-ui border border-surface-border bg-surface px-3 py-2 text-sm font-semibold text-ink-primary transition-colors hover:bg-surface-hover disabled:opacity-60"
          >
            <DownloadSimple size={16} weight="bold" aria-hidden="true" />
            {downloading ? "Opening…" : "Download the original"}
          </button>
        </div>
      )}

      {error && <p className="text-sm text-danger-text">{error}</p>}
    </section>
  );
}
