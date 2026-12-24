// src/components/ui/SecureLightbox.tsx
"use client";

import { useEffect, useState } from "react";
import {
  X,
  ArrowSquareOut as ExternalLink,
  CircleNotch as Loader2,
  Warning as AlertTriangle,
  ArrowsClockwise as RefreshCw,
  FileText,
} from "@phosphor-icons/react/ssr";
import { fetchSignedUrl } from "@/lib/api/files";
import OverlayPortal from "./OverlayPortal";

interface SecureLightboxProps {
  url: string | null; // stored API URL; null = closed
  title?: string;
  onClose: () => void;
}

export default function SecureLightbox({ url, title = "Document", onClose }: SecureLightboxProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // ✅ iOS Safari cannot render PDFs inside an iframe — show an open-card instead
  const isIOS = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);

  const isPdf = url ? /\.pdf($|\?)/i.test(url) : false;

  // Resolve the signed URL whenever a document is opened or retried.
  // ✅ bustCache=true on retry defeats aggressive mobile carrier proxies that stale-serve lookups.
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    setSignedUrl(null);
    setFailed(false);

    fetchSignedUrl(url, attempt > 0)
      .then((u) => {
        if (cancelled) return;
        if (u) {
          setSignedUrl(u);
        } else {
          setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [url, attempt]);

  // Esc key closes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (url) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [url, onClose]);

  if (!url) return null;

  const retry = () => setAttempt((a) => a + 1);

  return (
    <OverlayPortal onClose={onClose} closeOnEscape={false}>
      <div className="fixed inset-0 z-[9999] bg-scrim/70 flex items-center justify-center p-4" onClick={onClose}>
        <div
          className="bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 animate-duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-surface-border)]">
            <h4 className="text-sm font-bold text-[var(--color-ink)] truncate">{title}</h4>
            <div className="flex items-center gap-1">
              {signedUrl && (
                <button
                  type="button"
                  onClick={() => window.open(signedUrl, "_blank")}
                  title="Open in new tab"
                  className="p-1.5 rounded-ui text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  <ExternalLink size={15} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                title="Close"
                className="p-1.5 rounded-ui text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)] transition-colors"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-auto bg-scrim/40 flex items-center justify-center min-h-[300px]">
            {failed ? (
              <div className="p-8 text-center">
                <AlertTriangle size={28} className="text-warning mx-auto mb-2" aria-hidden="true" />
                <p className="text-xs text-[var(--color-ink-muted)] mb-4">
                  Unable to load this document. Check your connection and retry.
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={retry}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-ui bg-[var(--color-primary)] text-on-brand text-xs font-semibold hover:opacity-90 transition-opacity active:scale-95"
                  >
                    <RefreshCw size={12} aria-hidden="true" /> Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => window.open(signedUrl || url, "_blank")}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-ui border border-[var(--color-surface-border)] text-[var(--color-ink)] text-xs font-semibold hover:bg-[var(--color-surface-hover)] transition-colors active:scale-95"
                  >
                    <ExternalLink size={12} aria-hidden="true" /> Open in browser
                  </button>
                </div>
              </div>
            ) : !signedUrl ? (
              <Loader2 size={24} className="animate-spin text-[var(--color-ink-muted)]" aria-hidden="true" />
            ) : isPdf ? (
              isIOS ? (
                // ✅ iOS Safari cannot render PDFs in iframes — open-card instead
                <div className="p-8 text-center">
                  <div className="w-14 h-14 rounded-ui bg-[var(--color-surface-hover)] flex items-center justify-center mx-auto mb-3">
                    <FileText size={24} className="text-[var(--color-ink-muted)]" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-[var(--color-ink-muted)] mb-4">
                    PDF preview is not supported on this device.
                  </p>
                  <button
                    type="button"
                    onClick={() => window.open(signedUrl, "_blank")}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-ui bg-[var(--color-primary)] text-on-brand text-xs font-semibold hover:opacity-90 transition-opacity active:scale-95"
                  >
                    <ExternalLink size={12} aria-hidden="true" /> Open PDF
                  </button>
                </div>
              ) : (
                <iframe src={signedUrl} title={title} className="w-full h-[70vh] bg-white" />
              )
            ) : (
              <img
                src={signedUrl}
                alt={title}
                className="max-w-full max-h-[70vh] object-contain"
                onError={() => setFailed(true)} // ✅ dead/expired image → retry UI
                referrerPolicy="no-referrer" // ✅ ADD THIS LINE
              />
            )}
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
}
