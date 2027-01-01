// src/components/ui/photo-viewer/ViewerControls.tsx
// The thin controls over a full-screen photo: back arrow, name and "2 of 3" at
// the top, small thumbnails at the bottom, and arrows on big screens. A tap on
// the photo hides them so only the photo is left.
"use client";

import { ArrowLeft, CaretLeft, CaretRight } from "@phosphor-icons/react/ssr";
import SecureImage from "@/components/ui/SecureImage";

interface ViewerControlsProps {
  photos: { id: number | string; url: string }[];
  index: number;
  title: string;
  visible: boolean;
  onBack: () => void;
  onPick: (index: number) => void;
  sign?: (src: string) => Promise<string | null>;
}

export default function ViewerControls({ photos, index, title, visible, onBack, onPick, sign }: ViewerControlsProps) {
  const many = photos.length > 1;
  const fade = `transition-opacity duration-200 ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`;

  return (
    <>
      <div
        className={`absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-black/70 to-transparent px-2 pb-8 pt-[calc(env(safe-area-inset-top,0px)+8px)] ${fade}`}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Close photos"
          className="rounded-full p-2.5 text-white transition-colors hover:bg-white/10 active:scale-95"
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{title}</p>
          {many && (
            <p className="text-xs text-white/70">
              {index + 1} of {photos.length}
            </p>
          )}
        </div>
      </div>

      {many && (
        <>
          <div
            className={`absolute inset-x-0 bottom-0 flex justify-center gap-2 bg-gradient-to-t from-black/70 to-transparent px-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-10 ${fade}`}
          >
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPick(i)}
                aria-label={`Photo ${i + 1}`}
                aria-current={i === index}
                className={`h-12 w-12 overflow-hidden rounded-ui transition-all ${
                  i === index ? "opacity-100 ring-2 ring-white" : "opacity-50 hover:opacity-80"
                }`}
              >
                <SecureImage sign={sign} src={p.url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>

          {/* Arrows for a mouse; phones swipe. */}
          {index > 0 && (
            <button
              type="button"
              onClick={() => onPick(index - 1)}
              aria-label="Previous photo"
              className={`absolute left-4 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/40 p-3 text-white backdrop-blur hover:bg-black/60 lg:block ${fade}`}
            >
              <CaretLeft size={22} aria-hidden="true" />
            </button>
          )}
          {index < photos.length - 1 && (
            <button
              type="button"
              onClick={() => onPick(index + 1)}
              aria-label="Next photo"
              className={`absolute right-4 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/40 p-3 text-white backdrop-blur hover:bg-black/60 lg:block ${fade}`}
            >
              <CaretRight size={22} aria-hidden="true" />
            </button>
          )}
        </>
      )}
    </>
  );
}
