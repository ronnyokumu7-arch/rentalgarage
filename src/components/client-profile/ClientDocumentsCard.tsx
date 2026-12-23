// src/components/client-profile/ClientDocumentsCard.tsx
// The client's ID, licence and selfie photos, labelled. Click to view large; upload or replace the ID and licence.
"use client";

import { useRef, useState } from "react";
import { CircleNotch, FileText, ImageSquare, UploadSimple } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import SecureImage from "@/components/ui/SecureImage";
import SecureLightbox from "@/components/ui/SecureLightbox";
import { clientsApi } from "@/lib/api/clients";
import type { Client } from "@/lib/types";

type Uploadable = "id" | "dl";
interface Doc {
  key: string;
  label: string;
  url: string | null | undefined;
  upload?: Uploadable;
}

function docs(c: Client): Doc[] {
  const list: Doc[] = [
    {
      key: "id-front",
      label: c.id_type === "passport" ? "Passport" : "ID, front",
      url: c.id_image_front,
      upload: "id",
    },
    { key: "id-back", label: "ID, back", url: c.id_image_back },
  ];
  if (c.driving_arrangement === "self_drive")
    list.push({ key: "dl", label: "Driving licence", url: c.dl_image_front, upload: "dl" });
  list.push({ key: "selfie", label: "Selfie with ID", url: c.selfie_with_id_image });
  if (c.driving_arrangement === "own_driver" && c.driver) {
    list.push({ key: "driver-id", label: "Driver's ID", url: c.driver.id_image_front });
    list.push({ key: "driver-dl", label: "Driver's licence", url: c.driver.dl_image_front });
  }
  return list.filter((d) => d.url || d.upload);
}

function UploadButton({
  label,
  text,
  busy,
  disabled,
  onClick,
}: {
  label: string;
  text: string;
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-ui bg-surface/90 px-2 py-1 text-xs font-semibold text-ink-primary shadow-card backdrop-blur-sm transition-colors hover:bg-surface disabled:opacity-60"
    >
      {busy ? (
        <CircleNotch size={12} className="animate-spin" aria-hidden="true" />
      ) : (
        <UploadSimple size={12} weight="bold" aria-hidden="true" />
      )}
      {busy ? "Uploading…" : text}
    </button>
  );
}

export default function ClientDocumentsCard({ client, onChanged }: { client: Client; onChanged: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<Uploadable | null>(null);
  const [uploading, setUploading] = useState<Uploadable | null>(null);
  const [viewing, setViewing] = useState<Doc | null>(null);
  const list = docs(client);

  const pick = (kind: Uploadable) => {
    setTarget(kind);
    input.current?.click();
  };

  const upload = async (file: File | undefined) => {
    if (!file || !target) return;
    const kind = target;
    setUploading(kind);
    try {
      if (kind === "id") await clientsApi.uploadIdFront(client.id, file);
      else await clientsApi.uploadDlFront(client.id, file);
      onChanged();
    } catch {
      // the API client already showed the error
    } finally {
      setUploading(null);
    }
  };

  return (
    <div id="documents" className="scroll-mt-24">
      <PortalCard
        icon={FileText}
        title="Documents"
        description="Their ID and licence photos. Click one to see it large."
      >
        <input
          ref={input}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          aria-label="Choose a document photo"
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
                    <span className="text-xs">Not uploaded</span>
                  </div>
                )}
                {d.upload && (
                  <UploadButton
                    label={`${d.url ? "Replace" : "Upload"} ${d.label}`}
                    text={d.url ? "Replace" : "Upload"}
                    busy={uploading === d.upload}
                    disabled={uploading !== null}
                    onClick={() => pick(d.upload as Uploadable)}
                  />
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
