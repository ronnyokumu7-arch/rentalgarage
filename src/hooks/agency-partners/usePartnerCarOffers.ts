// src/hooks/agency-partners/usePartnerCarOffers.ts
// Cars the partner has sent for review (drafts stay private to the partner).
"use client";

import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "@/lib/notifications";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { openDocumentInNewTab } from "@/lib/open-document";
import type { CarOffer } from "@/lib/agency-partners/types";

type DocKind = "insurance" | "inspection" | "service";

/** To review first, then waiting for the partner, then the rest (already newest first). */
const rank = (o: CarOffer) => (o.status === "submitted" ? 0 : o.status === "changes_requested" ? 1 : 2);

export function usePartnerCarOffers(partnerId: number) {
  const { scope, isAdmin } = useAgencyPartnerScope();
  const [opening, setOpening] = useState<string | null>(null);
  const query = useQuery({
    queryKey: agencyPartnerKeys.carOffers(scope, partnerId),
    queryFn: () => agencyPartnersApi.carOffers(partnerId),
    enabled: isAdmin && Number.isFinite(partnerId),
    select: (rows: CarOffer[]) => [...rows].sort((a, b) => rank(a) - rank(b)),
  });

  const openDocument = useCallback(
    async (offerId: number, kind: DocKind) => {
      setOpening(`${offerId}:${kind}`);
      const ok = await openDocumentInNewTab(
        () => agencyPartnersApi.carOfferDocumentLink(partnerId, offerId, kind),
        () => agencyPartnersApi.carOfferDocumentFile(partnerId, offerId, kind),
      );
      setOpening(null);
      if (!ok) toast.error("We couldn't open the document. Please try again.");
    },
    [partnerId],
  );

  const offers = query.data ?? [];
  return {
    offers,
    toReview: offers.filter((o) => o.status === "submitted").length,
    loading: query.isPending,
    failed: query.isError,
    retry: () => void query.refetch(),
    openDocument,
    isOpening: (offerId: number, kind: DocKind) => opening === `${offerId}:${kind}`,
  };
}
