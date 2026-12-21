// src/hooks/partner/portal/useCarOffer.ts
// One offered car: load it, save changes, upload and open documents, send or withdraw.
"use client";

import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { openDocumentInNewTab } from "@/lib/open-document";
import type { CarDocumentKind, CarOffer, CarOfferUpdate } from "@/lib/partner/types";
import { DOCUMENT_NAME, MAX_DOCUMENT_BYTES } from "./useCarCare";
import { portalKeys, usePortalScope } from "./portalKeys";

export const EDITABLE_OFFER = new Set(["draft", "changes_requested"]);

export function useCarOffer(id: number) {
  const { scope, ready } = usePortalScope();
  const qc = useQueryClient();
  const [opening, setOpening] = useState<CarDocumentKind | null>(null);

  const offer = useQuery({
    queryKey: portalKeys.carOffer(scope, id),
    queryFn: () => partnerPortalApi.carOffer(id),
    enabled: ready && Number.isFinite(id) && id > 0,
    retry: false,
  });

  const settle = useCallback(
    (next: CarOffer) => {
      qc.setQueryData(portalKeys.carOffer(scope, id), next);
      void qc.invalidateQueries({ queryKey: portalKeys.carOffers(scope) });
      if (next.status === "approved") void qc.invalidateQueries({ queryKey: portalKeys.cars(scope) });
    },
    [qc, scope, id],
  );

  const update = useMutation({
    mutationFn: (data: CarOfferUpdate) => partnerPortalApi.updateCarOffer(id, data),
    onSuccess: (next) => {
      settle(next);
      toast.success("Saved.");
    },
  });

  const upload = useMutation({
    mutationFn: ({ kind, file }: { kind: CarDocumentKind; file: File }) =>
      partnerPortalApi.uploadCarOfferDocument(id, kind, file),
    onSuccess: (next, { kind }) => {
      settle(next);
      toast.success(`${DOCUMENT_NAME[kind]} uploaded.`);
    },
  });

  const send = useMutation({
    mutationFn: () => partnerPortalApi.sendCarOffer(id),
    onSuccess: (next) => {
      settle(next);
      toast.success("Sent. Your agency will review it and let you know.");
    },
  });

  const withdraw = useMutation({
    mutationFn: () => partnerPortalApi.withdrawCarOffer(id),
    onSuccess: (next) => {
      settle(next);
      toast.success("Withdrawn.");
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
        () => partnerPortalApi.carOfferDocumentLink(id, kind),
        () => partnerPortalApi.carOfferDocumentFile(id, kind),
      );
      setOpening(null);
      if (!ok) toast.error("We couldn't open the document. Please try again.");
    },
    [id],
  );

  return {
    offer,
    editable: offer.data ? EDITABLE_OFFER.has(offer.data.status) : false,
    save: update.mutateAsync,
    saving: update.isPending,
    uploadDocument,
    uploading: upload.isPending ? (upload.variables?.kind ?? null) : null,
    openDocument,
    opening,
    send: () => send.mutate(),
    sending: send.isPending,
    withdraw: () => withdraw.mutate(),
    withdrawing: withdraw.isPending,
  };
}
