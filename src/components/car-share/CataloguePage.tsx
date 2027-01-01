// src/components/car-share/CataloguePage.tsx
// An agency's shared catalogue: its name, how many cars, a row of car types to
// narrow the list, and one card per car (tap = the car's own page). Always
// light (src/lib/always-light.ts).
"use client";

import { useEffect, useMemo, useState } from "react";
import { CircleNotch, WhatsappLogo } from "@phosphor-icons/react/ssr";
import CatalogueCard from "@/components/car-share/CatalogueCard";
import SharedCarGone from "@/components/car-share/SharedCarGone";
import { fetchSharedCatalogue, SharedCarError, type SharedCatalogue } from "@/lib/api/carShare";
import { getWhatsAppNumber } from "@/components/client/mobile/helpers";
import { bodyTypeLabel } from "@/lib/fleet/body-types";

const ALL = "all";

export default function CataloguePage({ code }: { code: string }) {
  const [view, setView] = useState<SharedCatalogue | null>(null);
  const [failed, setFailed] = useState<{ message: string; gone: boolean } | null>(null);
  const [type, setType] = useState(ALL);
  const [pageUrl, setPageUrl] = useState("");

  useEffect(() => {
    setPageUrl(window.location.href.split("#")[0]);
    fetchSharedCatalogue(code)
      .then(setView)
      .catch((err) =>
        setFailed({
          message: err instanceof Error ? err.message : "This page couldn't load.",
          gone: err instanceof SharedCarError && err.gone,
        })
      );
  }, [code]);

  // The car types in this catalogue, in the order they first appear.
  const types = useMemo(() => {
    const seen = new Map<string, string>();
    for (const c of view?.cars ?? []) {
      const label = bodyTypeLabel(c.body_type);
      if (c.body_type && label && !seen.has(c.body_type)) seen.set(c.body_type, label);
    }
    return Array.from(seen, ([value, label]) => ({ value, label }));
  }, [view]);

  if (failed)
    return (
      <SharedCarGone
        title={failed.gone ? "This catalogue isn't available" : undefined}
        message={failed.message}
        retry={!failed.gone}
      />
    );
  if (!view)
    return (
      <main className="flex min-h-svh items-center justify-center bg-surface-sunken text-ink-faint">
        <CircleNotch size={28} className="animate-spin" aria-label="Loading" />
      </main>
    );

  const shown = type === ALL ? view.cars : view.cars.filter((c) => c.body_type === type);
  const wa = getWhatsAppNumber(view.agency.phone);
  const waLink = wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${view.agency.name}, I saw your cars here: ${pageUrl}`)}`
    : null;

  return (
    <main className="min-h-svh bg-surface-sunken">
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-5">
        <header className="flex items-center gap-3">
          {view.agency.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- served by the API for this link, not by Next
            <img
              src={view.agency.logo_url}
              alt=""
              className="h-12 w-12 rounded-ui border border-surface-border bg-white object-contain"
            />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-ui bg-primary-muted font-display text-base font-bold text-primary-text">
              {view.agency.name.slice(0, 2)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-bold text-ink-primary">{view.agency.name}</p>
            <p className="text-sm text-ink-muted">
              {view.cars.length} {view.cars.length === 1 ? "car" : "cars"} for hire
            </p>
          </div>
          {waLink && (
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-neutral inline-flex h-10 shrink-0 items-center gap-1.5 rounded-ui px-3 text-sm font-semibold"
            >
              <WhatsappLogo size={18} weight="fill" className="text-whatsapp" aria-hidden="true" />
              Chat
            </a>
          )}
        </header>

        {types.length > 1 && (
          <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4">
            {[{ value: ALL, label: "All cars" }, ...types].map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={type === t.value}
                onClick={() => setType(t.value)}
                className={`shrink-0 rounded-ui border px-3 py-1.5 text-sm font-semibold transition-colors ${
                  type === t.value
                    ? "border-primary bg-primary text-on-brand"
                    : "border-surface-border bg-surface text-ink-secondary hover:bg-surface-hover"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {view.cars.length === 0 ? (
          <p className="mt-10 text-center text-sm text-ink-muted">No cars to show right now. Check back soon.</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {shown.map((c) => (
              <CatalogueCard key={c.code} card={c} catalogueCode={code} />
            ))}
          </div>
        )}

        <p className="mt-10 text-center text-2xs text-ink-faint">Powered by Rental Garage</p>
      </div>
    </main>
  );
}
