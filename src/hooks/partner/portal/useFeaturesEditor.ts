// src/hooks/partner/portal/useFeaturesEditor.ts
// Add and remove the car's features (spare wheel, jack...), then save them together.
"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { PortalCarUpdate } from "@/lib/partner/types";

export const MAX_FEATURES = 30;

export function useFeaturesEditor(saved: string[], save: (data: PortalCarUpdate) => Promise<unknown>) {
  const [items, setItems] = useState(saved);
  const [draft, setDraft] = useState("");
  const savedKey = saved.join("\u0000");

  useEffect(() => {
    setItems(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the saved list really changes
  }, [savedKey]);

  const add = (e?: FormEvent) => {
    e?.preventDefault();
    const text = draft.replace(/\s+/g, " ").trim().slice(0, 60);
    if (!text || items.length >= MAX_FEATURES) return;
    if (!items.some((x) => x.toLowerCase() === text.toLowerCase())) setItems([...items, text]);
    setDraft("");
  };

  const remove = (item: string) => setItems(items.filter((x) => x !== item));
  const changed = items.join("\u0000") !== savedKey;
  const submit = () => save({ features: items }).catch(() => undefined);

  return { items, draft, setDraft, add, remove, changed, submit, full: items.length >= MAX_FEATURES };
}
