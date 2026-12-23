// src/components/partner/car/FeaturesCard.tsx
// What comes with the car, so the agency and its clients know.
"use client";

import { ListChecks, Plus, X } from "@phosphor-icons/react";
import Spinner from "@/components/ui/Spinner";
import PortalCard from "@/components/partner/shared/PortalCard";
import { useFeaturesEditor } from "@/hooks/partner/portal/useFeaturesEditor";
import type { PortalCarUpdate } from "@/lib/partner/types";

interface Props {
  features: string[];
  save: (data: PortalCarUpdate) => Promise<unknown>;
  saving: boolean;
}

export default function FeaturesCard({ features, save, saving }: Props) {
  const ed = useFeaturesEditor(features, save);
  return (
    <PortalCard
      icon={ListChecks}
      title="What's in the car"
      description="Spare wheel, jack, first aid kit and the like."
    >
      {ed.items.length === 0 ? (
        <p className="rounded-ui bg-surface-sunken px-4 py-5 text-center text-sm text-ink-muted">Nothing listed yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {ed.items.map((item) => (
            <li
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full border border-surface-border bg-surface-hover py-1.5 pl-3.5 pr-1.5 text-sm font-medium text-ink-primary"
            >
              {item}
              <button
                type="button"
                onClick={() => ed.remove(item)}
                aria-label={`Remove ${item}`}
                className="rounded-full p-1 text-ink-subtle transition-colors hover:bg-danger-bg hover:text-danger focus-visible:focus-ring"
              >
                <X size={12} weight="bold" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={ed.add} className="mt-5 flex gap-2">
        <label htmlFor="new-feature" className="sr-only">
          Add a feature
        </label>
        <input
          id="new-feature"
          value={ed.draft}
          onChange={(e) => ed.setDraft(e.target.value)}
          maxLength={60}
          disabled={ed.full}
          placeholder={ed.full ? "That's the most you can list" : "Add an item, e.g. Car jack"}
          className="min-w-0 flex-1 rounded-ui border border-surface-border bg-surface px-3.5 py-2.5 text-sm text-ink-primary outline-none transition-all placeholder-ink-faint focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
        <button
          type="submit"
          disabled={!ed.draft.trim() || ed.full}
          className="btn-outline inline-flex items-center gap-1.5 rounded-ui px-4 text-sm font-semibold disabled:opacity-50"
        >
          <Plus size={16} weight="bold" aria-hidden="true" />
          Add
        </button>
      </form>

      {ed.changed && (
        <button
          type="button"
          onClick={() => void ed.submit()}
          disabled={saving}
          className="btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 rounded-ui py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {saving && <Spinner size="sm" color="white" />}
          {saving ? "Saving..." : "Save changes"}
        </button>
      )}
    </PortalCard>
  );
}
