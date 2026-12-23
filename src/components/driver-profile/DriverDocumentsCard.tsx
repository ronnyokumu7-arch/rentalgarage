// src/components/driver-profile/DriverDocumentsCard.tsx
// The driver's ID, licence and selfie photos from their verification. Click to view large.
"use client";

import { useState } from "react";
import { FileText, ImageSquare } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import SecureImage from "@/components/ui/SecureImage";
import SecureLightbox from "@/components/ui/SecureLightbox";
import type { Driver } from "@/lib/types";

interface Doc {
  key: string;
  label: string;
  url: string | null | undefined;
}

const docs = (d: Driver): Doc[] => [
  { key: "id-front", label: "ID, front", url: d.id_front_key },
  { key: "id-back", label: "ID, back", url: d.id_back_key },
  { key: "dl", label: "Driving licence", url: d.dl_photo_key },
  { key: "selfie", label: "Selfie with ID", url: d.selfie_with_id_key },
];

export default function DriverDocumentsCard({ driver }: { driver: Driver }) {
  const [viewing, setViewing] = useState<Doc | null>(null);
  const list = docs(driver);
  const any = list.some((d) => d.url);

  return (
    <div id="documents" className="scroll-mt-24">
      <PortalCard
        icon={FileText}
        title="Documents"
        description={
          any
            ? "From their verification. Click one to see it large."
            : "They arrive when the driver completes their verification link."
        }
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {list.map((d) => (
            <li key={d.key} className="min-w-0">
              <div className="group relative aspect-[4/3] overflow-hidden rounded-ui border border-surface-border bg-surface-sunken">
                {d.url ? (
                  <button
                    type="button"
                    onClick={() => setViewing(d)}
                    aria-label={`View ${d.label}`}
                    className="absolute inset-0"
                  >
                    <SecureImage
                      src={d.url}
                      alt={d.label}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      fallback={<FileText size={28} aria-hidden="true" className="m-auto mt-8 text-ink-faint" />}
                    />
                  </button>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-1 text-ink-faint">
                    <ImageSquare size={28} aria-hidden="true" />
                    <span className="text-xs">Not sent yet</span>
                  </div>
                )}
              </div>
              <p className="mt-1.5 truncate text-xs font-semibold text-ink-secondary">{d.label}</p>
            </li>
          ))}
        </ul>
      </PortalCard>
      <SecureLightbox url={viewing?.url ?? null} title={viewing?.label} onClose={() => setViewing(null)} />
    </div>
  );
}
