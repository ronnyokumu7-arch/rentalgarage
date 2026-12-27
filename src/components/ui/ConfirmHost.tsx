// src/components/ui/ConfirmHost.tsx
// Shows the app's confirmation dialog for confirmAction() (lib/utils/confirmAction).
// Mounted once in the root layout; one question at a time, in order.
"use client";

import { useEffect, useState } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { confirmDialogParts, registerConfirmHost, type ConfirmRequest } from "@/lib/utils/confirmAction";

export default function ConfirmHost() {
  const [queue, setQueue] = useState<ConfirmRequest[]>([]);

  useEffect(() => registerConfirmHost((request) => setQueue((q) => [...q, request])), []);

  const current = queue[0];
  if (!current) return null;
  const parts = confirmDialogParts(current.message, current.options);

  const answer = (confirmed: boolean) => {
    current.resolve(confirmed);
    setQueue((q) => q.slice(1));
  };

  return (
    <ConfirmDialog
      open
      title={parts.title}
      message={parts.body}
      variant={parts.danger ? "danger" : "neutral"}
      confirmLabel={parts.confirmLabel}
      cancelLabel={parts.cancelLabel}
      onConfirm={() => answer(true)}
      onClose={() => answer(false)}
    />
  );
}
