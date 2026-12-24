// src/hooks/client-portal/useClientPortalSetup.ts
// Invite link: choose the portal password, then hand over to the normal sign-in.
"use client";

import { useState, type FormEvent } from "react";
import { CLIENT_TENANT_KEY } from "@/context/ClientAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { useNewPasswordFields } from "@/hooks/partner/useNewPasswordFields";
import { clientsApi } from "@/lib/api/clients";

export interface PortalSetupDone {
  email: string;
  password: string;
  tenant_id: number;
}

export function useClientPortalSetup(token: string | null, clientId: number | null, tenantId: number | null) {
  const fields = useNewPasswordFields();
  const submission = useFormSubmission();
  const [done, setDone] = useState<PortalSetupDone | null>(null);
  const linkIsComplete = Boolean(token && clientId && tenantId);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!linkIsComplete || !fields.isValid) return;
    void submission.run(async () => {
      const result = await clientsApi.setupPortal({
        token: token as string,
        client_id: clientId as number,
        tenant_id: tenantId as number,
        password: fields.password,
      });
      localStorage.setItem(CLIENT_TENANT_KEY, String(result.tenant_id));
      // The sign-in step uses these once to send the first code.
      setDone({ email: result.email, password: fields.password, tenant_id: result.tenant_id });
    });
  };

  return { ...fields, ...submission, linkIsComplete, done, onSubmit };
}
