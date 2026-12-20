// src/hooks/agency-partners/useAgreementDocument.ts
// Attach the signed agreement, and open it through a short-lived signed link.
"use client";

import { useCallback, useState } from "react";
import toast from "@/lib/notifications";
import { fetchSignedUrl } from "@/components/ui/SecureImage";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";

const MAX_BYTES = 10 * 1024 * 1024;
export const AGREEMENT_FILE_TYPES = "application/pdf,image/jpeg,image/png";

export function useAgreementDocument(partnerId: number) {
  const action = usePartnerAction(partnerId);
  const [opening, setOpening] = useState(false);

  const upload = useCallback(
    async (file: File) => {
      if (file.size > MAX_BYTES) {
        toast.error("That file is over 10 MB. Please upload a smaller copy.");
        return;
      }
      await action.submit(() => agencyPartnersApi.uploadAgreementDocument(partnerId, file));
    },
    [action, partnerId],
  );

  const open = useCallback(async (storedUrl: string) => {
    // Open the tab now (inside the click) so popup blockers allow it, then point it at the file.
    const tab = window.open("about:blank", "_blank");
    setOpening(true);
    try {
      const url = await fetchSignedUrl(storedUrl, true);
      if (url && tab) {
        tab.opener = null;
        tab.location.href = url;
      } else {
        tab?.close();
        toast.error("We couldn't open the document. Please try again.");
      }
    } finally {
      setOpening(false);
    }
  }, []);

  return { upload, uploading: action.submitting, open, opening };
}
