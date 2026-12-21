// src/hooks/partner/portal/useCarCare.ts
// Changes a partner makes to their own car. Each one goes live at once and the agency is told.
"use client";

import { useCallback, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import type { CarDocumentKind, PortalCarDetail, PortalCarUpdate } from "@/lib/partner/types";
import { portalKeys, usePortalScope } from "./portalKeys";

export const CAR_DOCUMENT_TYPES = "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif";
const MAX_BYTES = 10 * 1024 * 1024;

export const DOCUMENT_NAME: Record<CarDocumentKind, string> = {
  insurance: "Insurance document",
  inspection: "Inspection report",
};

export function useCarCare(id: number) {
  const { scope } = usePortalScope();
  const qc = useQueryClient();
  const [opening, setOpening] = useState<CarDocumentKind | null>(null);

  const settle = useCallback(
    (car: PortalCarDetail) => {
      qc.setQueryData(portalKeys.car(scope, id), car);
      void qc.invalidateQueries({ queryKey: portalKeys.cars(scope) });
    },
    [qc, scope, id],
  );

  const update = useMutation({
    mutationFn: (data: PortalCarUpdate) => partnerPortalApi.updateCar(id, data),
    onSuccess: (car) => {
      settle(car);
      toast.success("Saved. Your agency has been told.");
    },
  });

  const upload = useMutation({
    mutationFn: ({ kind, file }: { kind: CarDocumentKind; file: File }) =>
      partnerPortalApi.uploadCarDocument(id, kind, file),
    onSuccess: (car, { kind }) => {
      settle(car);
      toast.success(`${DOCUMENT_NAME[kind]} uploaded. Your agency has been told.`);
    },
  });

  const uploadDocument = useCallback(
    (kind: CarDocumentKind, file: File) => {
      if (file.size > MAX_BYTES) {
        toast.error("That file is over 10 MB. Please upload a smaller copy.");
        return;
      }
      upload.mutate({ kind, file });
    },
    [upload],
  );

  const openDocument = useCallback(
    async (kind: CarDocumentKind) => {
      // Open the tab inside the click so popup blockers allow it, then point it at the file.
      const tab = window.open("about:blank", "_blank");
      setOpening(kind);
      try {
        const link = await partnerPortalApi.carDocumentLink(id, kind);
        const url = link ?? URL.createObjectURL(await partnerPortalApi.carDocumentFile(id, kind));
        if (tab) {
          tab.opener = null;
          tab.location.href = url;
        }
        if (!link) window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch {
        tab?.close();
        toast.error("We couldn't open the document. Please try again.");
      } finally {
        setOpening(null);
      }
    },
    [id],
  );

  return {
    save: update.mutateAsync,
    saving: update.isPending,
    uploadDocument,
    uploading: upload.isPending ? upload.variables?.kind ?? null : null,
    openDocument,
    opening,
  };
}
