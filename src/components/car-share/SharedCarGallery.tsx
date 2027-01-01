// src/components/car-share/SharedCarGallery.tsx
// The photos at the top of a shared car's page: swipe through them, tap one to
// open the full-screen viewer. No photos: a calm placeholder with a car icon.
"use client";

import { useCallback, useRef, useState } from "react";
import { Car } from "@phosphor-icons/react/ssr";
import PhotoViewer from "@/components/ui/photo-viewer/PhotoViewer";
import { sharedPhotoUrl } from "@/lib/api/carShare";

/** Public photos need no signing: pass the address straight through. */
const asIs = async (src: string) => src;

export default function SharedCarGallery({ code, count, name }: { code: string; count: number; name: string }) {
  const photos = Array.from({ length: count }, (_, i) => ({ id: i + 1, url: sharedPhotoUrl(code, i + 1) }));
  const [index, setIndex] = useState(0);
  const [viewing, setViewing] = useState<number | null>(null);
  const [origin, setOrigin] = useState<DOMRect | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  const follow = useCallback((i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth });
  }, []);

  if (count === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-ui border border-surface-border bg-surface-sunken text-ink-faint">
        <Car size={56} weight="duotone" aria-hidden="true" />
      </div>
    );
  }

  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div ref={frame} className="relative overflow-hidden rounded-ui border border-surface-border bg-surface-sunken">
      <div
        ref={track}
        onScroll={count > 1 ? onScroll : undefined}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {photos.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setOrigin(frame.current?.getBoundingClientRect() ?? null);
              setViewing(i);
            }}
            aria-label={`See photo ${i + 1} of ${count} full screen`}
            className="aspect-[4/3] w-full shrink-0 snap-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- served by the API for this link, not by Next */}
            <img
              src={p.url}
              alt={i === 0 ? name : `${name}, photo ${i + 1}`}
              loading={i === 0 ? "eager" : "lazy"}
              draggable={false}
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>

      {count > 1 && (
        <>
          <span className="pointer-events-none absolute right-3 top-3 rounded-ui bg-black/45 px-2 py-0.5 text-2xs font-semibold text-white backdrop-blur">
            {index + 1} / {count}
          </span>
          <span
            className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1"
            aria-hidden="true"
          >
            {photos.map((p, i) => (
              <span
                key={p.id}
                className={`h-1.5 rounded-full shadow-card transition-all ${i === index ? "w-4 bg-white" : "w-1.5 bg-white/60"}`}
              />
            ))}
          </span>
        </>
      )}

      <PhotoViewer
        photos={photos}
        startIndex={viewing}
        title={name}
        originRect={origin}
        onIndexChange={follow}
        sign={asIs}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
