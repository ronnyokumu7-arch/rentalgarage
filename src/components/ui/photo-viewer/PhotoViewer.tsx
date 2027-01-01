// src/components/ui/photo-viewer/PhotoViewer.tsx
// A full-screen photo viewer that feels like the phone's own: black, edge to
// edge, grows out of the photo you tapped and shrinks back into it.
// Swipe sideways between photos, drag down (or press back) to close, pinch or
// double-tap to zoom, tap to hide the controls. No download or browser link.
//   <PhotoViewer photos={photos} startIndex={i} title="Toyota Prado"
//                originRect={rect} onClose={() => setOpen(null)} />
// For documents (PDFs, IDs) keep using SecureLightbox.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import OverlayPortal from "@/components/ui/OverlayPortal";
import SecureImage from "@/components/ui/SecureImage";
import ViewerControls from "@/components/ui/photo-viewer/ViewerControls";
import { useBackToClose } from "@/hooks/photo-viewer/useBackToClose";
import { usePhotoGestures } from "@/hooks/photo-viewer/usePhotoGestures";

const CLOSE_MS = 240;

export interface ViewerPhoto {
  id: number | string;
  url: string;
}

interface PhotoViewerProps {
  photos: ViewerPhoto[];
  /** Which photo to open on; null keeps the viewer closed. */
  startIndex: number | null;
  /** The car's name (or whatever the photos show). */
  title: string;
  /** Where the photo sits on the page, so the viewer grows out of it. */
  originRect?: DOMRect | null;
  /** Called as the photo changes, so the page can follow along behind. */
  onIndexChange?: (index: number) => void;
  /** How to get a viewable link (see SecureImage). Public pages pass plain addresses through. */
  sign?: (src: string) => Promise<string | null>;
  onClose: () => void;
}

export default function PhotoViewer({ startIndex, ...rest }: PhotoViewerProps) {
  if (startIndex === null || rest.photos.length === 0) return null;
  return <ViewerBody startIndex={Math.min(startIndex, rest.photos.length - 1)} {...rest} />;
}

function ViewerBody({
  photos,
  startIndex,
  title,
  originRect,
  onIndexChange,
  sign,
  onClose,
}: PhotoViewerProps & { startIndex: number }) {
  const [index, setIndex] = useState(startIndex);
  const [phase, setPhase] = useState<"entering" | "open" | "closing">("entering");
  const [controls, setControls] = useState(true);
  const closing = useRef(false);

  const requestClose = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    setPhase("closing");
    window.setTimeout(onClose, CLOSE_MS);
  }, [onClose]);

  useBackToClose(requestClose);

  const { motion, goTo, handlers } = usePhotoGestures({
    count: photos.length,
    index,
    onIndex: setIndex,
    onDismiss: requestClose,
    onTap: () => setControls((v) => !v),
  });

  // Grow in on the next frame, once the start position has painted.
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setPhase("open")));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    onIndexChange?.(index);
  }, [index, onIndexChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goTo(index + 1);
      if (e.key === "ArrowLeft") goTo(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, index]);

  const open = phase === "open";
  const { offsetX, dragY, scale, tx, ty, dragging } = motion;

  // Live finger positions can only be expressed as inline transforms; every
  // colour and size still comes from the shared classes.
  const stage = open
    ? `translate3d(${tx}px, ${ty + dragY}px, 0) scale(${scale * (1 - Math.min(Math.abs(dragY) / 1200, 0.25))})`
    : originTransform(originRect);
  const backdrop = open ? 1 - Math.min(Math.abs(dragY) / 350, 0.85) : 0;
  const ease = dragging ? "" : "transition-[transform,opacity] duration-[240ms] ease-out";

  return (
    <OverlayPortal onClose={requestClose} blurClassName="">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${title}, photos`}
        className="fixed inset-0 select-none overflow-hidden"
      >
        <div className={`absolute inset-0 bg-black ${ease}`} style={{ opacity: backdrop }} aria-hidden="true" />

        <div className="absolute inset-0 touch-none" {...handlers}>
          <div
            className={`flex h-full ${dragging ? "" : "transition-transform duration-300 ease-out"}`}
            style={{ transform: `translate3d(calc(${-index * 100}% + ${offsetX}px), 0, 0)` }}
          >
            {photos.map((p, i) => (
              <div key={p.id} className="flex h-full w-full shrink-0 items-center justify-center">
                <div
                  className={`flex h-full w-full items-center justify-center ${ease}`}
                  style={i === index ? { transform: stage, opacity: open || phase === "closing" ? 1 : 0.6 } : undefined}
                >
                  <SecureImage
                    sign={sign}
                    src={p.url}
                    alt={`${title}, photo ${i + 1} of ${photos.length}`}
                    className="max-h-full max-w-full object-contain"
                    fallback={
                      <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <ViewerControls
          photos={photos}
          index={index}
          title={title}
          visible={controls && open && dragY === 0}
          onBack={requestClose}
          onPick={goTo}
          sign={sign}
        />
      </div>
    </OverlayPortal>
  );
}

/** Shrinks the full-screen photo down onto the spot it was opened from. */
function originTransform(rect?: DOMRect | null): string {
  if (!rect || typeof window === "undefined") return "scale(0.9)";
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const x = rect.left + rect.width / 2 - vw / 2;
  const y = rect.top + rect.height / 2 - vh / 2;
  return `translate3d(${x}px, ${y}px, 0) scale(${rect.width / vw})`;
}
