// src/components/car-share/SharedCarPage.tsx
// The public page of a shared car, like a WhatsApp catalogue item: the agency,
// the photos, the car and its price, then "Ask for this car" and WhatsApp
// pinned at the bottom. Always light (src/lib/always-light.ts).
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CaretLeft, ChatCircleText, CircleNotch, WhatsappLogo } from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";
import SharedCarDetails from "@/components/car-share/SharedCarDetails";
import SharedCarGallery from "@/components/car-share/SharedCarGallery";
import SharedCarGone from "@/components/car-share/SharedCarGone";
import SharedCarRequestSheet from "@/components/car-share/SharedCarRequestSheet";
import { fetchSharedCar, SharedCarError, type SharedCar } from "@/lib/api/carShare";
import { carName, whatsAppLink } from "@/lib/car-share/format";

export default function SharedCarPage({ code, catalogueCode }: { code: string; catalogueCode?: string }) {
  const [view, setView] = useState<SharedCar | null>(null);
  const [failed, setFailed] = useState<{ message: string; gone: boolean } | null>(null);
  const [asking, setAsking] = useState(false);
  const [pageUrl, setPageUrl] = useState("");

  useEffect(() => {
    setPageUrl(window.location.href.split("#")[0]);
    fetchSharedCar(code)
      .then(setView)
      .catch((err) =>
        setFailed({
          message: err instanceof Error ? err.message : "This page couldn't load.",
          gone: err instanceof SharedCarError && err.gone,
        })
      );
  }, [code]);

  if (failed) return <SharedCarGone message={failed.message} retry={!failed.gone} />;
  if (!view)
    return (
      <main className="flex min-h-svh items-center justify-center bg-surface-sunken text-ink-faint">
        <CircleNotch size={28} className="animate-spin" aria-label="Loading" />
      </main>
    );

  const whatsApp = whatsAppLink(view, pageUrl);
  const name = carName(view.car);

  return (
    <main className="min-h-svh bg-surface-sunken">
      <div className="mx-auto max-w-lg px-4 pb-32 pt-4">
        {catalogueCode && (
          <Link
            href={`/catalogue/${catalogueCode}`}
            className="-ml-1 mb-3 inline-flex items-center gap-1 text-sm font-semibold text-primary"
          >
            <CaretLeft size={16} weight="bold" aria-hidden="true" />
            All cars
          </Link>
        )}
        <header className="mb-4 flex items-center gap-3">
          {view.agency.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- served by the API for this link, not by Next
            <img
              src={view.agency.logo_url}
              alt=""
              className="h-10 w-10 rounded-ui border border-surface-border bg-white object-contain"
            />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-ui bg-primary-muted font-display text-sm font-bold text-primary-text">
              {view.agency.name.slice(0, 2)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink-primary">{view.agency.name}</p>
            <p className="text-xs text-ink-muted">Car hire</p>
          </div>
        </header>

        <SharedCarGallery code={code} count={view.photo_count} name={name} />
        <SharedCarDetails view={view} />

        <p className="mt-10 text-center text-2xs text-ink-faint">Powered by Rental Garage</p>
      </div>

      {/* Pinned actions, clear of the phone's home bar. */}
      <div className="fixed inset-x-0 bottom-0 border-t border-surface-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-lg gap-2 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-3">
          {whatsApp && (
            <a
              href={whatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-neutral inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-ui px-4 text-sm font-semibold"
            >
              <WhatsappLogo size={20} weight="fill" className="text-whatsapp" aria-hidden="true" />
              WhatsApp
            </a>
          )}
          <Button className="h-11 flex-1" icon={ChatCircleText} onClick={() => setAsking(true)}>
            Ask for this car
          </Button>
        </div>
      </div>

      <SharedCarRequestSheet open={asking} onClose={() => setAsking(false)} code={code} view={view} />
    </main>
  );
}
