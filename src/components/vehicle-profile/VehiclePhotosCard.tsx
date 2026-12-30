// src/components/vehicle-profile/VehiclePhotosCard.tsx
// The car's photos: add several at once (or drop them in), pick the cover, remove, view large.
"use client";

import { useRef, useState } from "react";
import { Camera, CircleNotch, ImageSquare, Plus, Star, Trash } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import PortalCard from "@/components/partner/shared/PortalCard";
import SecureImage from "@/components/ui/SecureImage";
import SecureLightbox from "@/components/ui/SecureLightbox";
import { MAX_PHOTOS, type VehiclePhotos } from "@/hooks/vehicle-profile/useVehiclePhotos";
import type { VehiclePhoto } from "@/lib/api/vehicleProfile";

const tileButton =
  "flex h-8 w-8 items-center justify-center rounded-ui bg-surface/90 text-ink-primary shadow-card backdrop-blur-sm transition-colors hover:bg-surface disabled:opacity-50";

export default function VehiclePhotosCard({ name, photos }: { name: string; photos: VehiclePhotos }) {
  const input = useRef<HTMLInputElement>(null);
  const [viewing, setViewing] = useState<VehiclePhoto | null>(null);
  const [removing, setRemoving] = useState<VehiclePhoto | null>(null);
  const [dragging, setDragging] = useState(false);
  const list = photos.photos ?? [];

  const pick = (files: FileList | null) => {
    const images = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (images.length) void photos.add(images);
  };

  const addTile = !photos.full && (
    <button
      type="button"
      onClick={() => input.current?.click()}
      disabled={photos.uploading}
      className="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded-ui border-2 border-dashed border-surface-border text-ink-muted transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
    >
      {photos.uploading ? (
        <CircleNotch size={22} className="animate-spin" aria-hidden="true" />
      ) : (
        <Plus size={22} weight="bold" aria-hidden="true" />
      )}
      <span className="text-xs font-semibold">{photos.uploading ? "Uploading…" : "Add photos"}</span>
    </button>
  );

  return (
    <div id="photos" className="scroll-mt-24">
      <PortalCard
        icon={Camera}
        title="Photos"
        description={
          list.length > MAX_PHOTOS
            ? `${list.length} photos. A car now takes up to ${MAX_PHOTOS}: remove ${list.length - MAX_PHOTOS} to add another.`
            : list.length
              ? `${list.length} of ${MAX_PHOTOS}. The first one is the cover.`
              : `Up to ${MAX_PHOTOS} photos. The first one becomes the cover.`
        }
      >
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          aria-label="Choose car photos"
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = "";
          }}
        />
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files);
          }}
          className={`rounded-ui transition-colors ${dragging ? "bg-primary-subtle ring-2 ring-primary" : ""}`}
        >
          {photos.loading ? (
            <p className="text-sm text-ink-subtle">Loading photos...</p>
          ) : list.length === 0 ? (
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={photos.uploading}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-ui border-2 border-dashed border-surface-border px-6 py-10 text-center transition-colors hover:border-primary disabled:opacity-60"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-subtle text-primary">
                {photos.uploading ? (
                  <CircleNotch size={24} className="animate-spin" aria-hidden="true" />
                ) : (
                  <ImageSquare size={24} weight="bold" aria-hidden="true" />
                )}
              </span>
              <span className="text-sm font-semibold text-ink-primary">
                {photos.uploading ? "Uploading…" : "Add photos of this car"}
              </span>
              <span className="text-xs text-ink-muted">
                Choose several at once, or drop them here. Front, side, back and inside work best.
              </span>
            </button>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {list.map((p) => (
                <li
                  key={p.id}
                  className="group relative aspect-[4/3] overflow-hidden rounded-ui border border-surface-border bg-surface-sunken"
                >
                  <button
                    type="button"
                    onClick={() => setViewing(p)}
                    aria-label={`View photo ${p.position + 1}`}
                    className="absolute inset-0"
                  >
                    <SecureImage
                      src={p.url}
                      alt={`${name}, photo ${p.position + 1}`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      fallback={<ImageSquare size={28} aria-hidden="true" className="m-auto mt-8 text-ink-faint" />}
                    />
                  </button>
                  {p.is_cover && (
                    <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-on-brand">
                      <Star size={12} weight="fill" aria-hidden="true" /> Cover
                    </span>
                  )}
                  <div className="absolute bottom-2 right-2 flex gap-1.5 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    {!p.is_cover && (
                      <button
                        type="button"
                        className={tileButton}
                        disabled={photos.busyId === p.id}
                        onClick={() => void photos.setCover(p.id)}
                        aria-label="Make this the cover"
                        title="Make cover"
                      >
                        <Star size={16} weight="bold" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      className={`${tileButton} hover:text-danger-text`}
                      disabled={photos.busyId === p.id}
                      onClick={() => setRemoving(p)}
                      aria-label="Remove photo"
                      title="Remove"
                    >
                      <Trash size={16} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
              {addTile && <li>{addTile}</li>}
            </ul>
          )}
        </div>
      </PortalCard>

      <SecureLightbox
        url={viewing?.url ?? null}
        title={viewing ? `${name}, photo ${viewing.position + 1}` : undefined}
        onClose={() => setViewing(null)}
      />
      {removing && (
        <FormModal
          open
          onClose={() => setRemoving(null)}
          tone="danger"
          title="Remove this photo?"
          subtitle={
            removing.is_cover ? "It's the cover, so the next photo becomes the cover." : "It's deleted for good."
          }
          submitLabel="Remove photo"
          submittingLabel="Removing…"
          submitting={photos.busyId === removing.id}
          onSubmit={() => void photos.remove(removing.id).then(() => setRemoving(null))}
        >
          <div className="aspect-[4/3] overflow-hidden rounded-ui border border-surface-border bg-surface-sunken">
            <SecureImage src={removing.url} alt="The photo to remove" className="h-full w-full object-cover" />
          </div>
        </FormModal>
      )}
    </div>
  );
}
