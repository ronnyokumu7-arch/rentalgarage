// src/hooks/partner/portal/useCarCare.ts
// Changes a partner makes to their own car. Each one goes live at once and the agency is told.
"use client";

import { useCallback, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { openDocumentInNewTab } from "@/lib/open-document";
import type { CarDocumentKind, PortalCarDetail, PortalCarUpdate } from "@/lib/partner/types";
import { portalKeys, usePortalScope } from "./portalKeys";

export const CAR_DOCUMENT_TYPES = "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif";
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

export const DOCUMENT_NAME: Record<CarDocumentKind, string> = {
  insurance: "Insurance document",
  inspection: "Inspection report",
  service: "Service record",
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
      if (file.size > MAX_DOCUMENT_BYTES) {
        toast.error("That file is over 10 MB. Please upload a smaller copy.");
        return;
      }
      upload.mutate({ kind, file });
    },
    [upload],
  );

  const openDocument = useCallback(
    async (kind: CarDocumentKind) => {
      setOpening(kind);
      const ok = await openDocumentInNewTab(
        () => partnerPortalApi.carDocumentLink(id, kind),
        () => partnerPortalApi.carDocumentFile(id, kind),
      );
      setOpening(null);
      if (!ok) toast.error("We couldn't open the document. Please try again.");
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
