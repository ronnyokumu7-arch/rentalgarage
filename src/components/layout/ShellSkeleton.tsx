// src/components/layout/ShellSkeleton.tsx
// The app's outline (menu rail, top bar, page shape, phone bottom bar) shown
// while the sign-in check runs, instead of a blank screen with a spinner.
// It is sent with the page's first HTML, so it appears the moment the page
// arrives. It holds no names, numbers or links: nothing about any agency or
// person, and nothing to click, so it can never show the wrong thing.
"use client";

import BrandArt from "@/components/brand/BrandArt";
import { useSiteBrand } from "@/context/site-brand";
import { hasWordmark } from "@/lib/site-brand";

const block = "bg-[var(--color-surface-hover)] rounded-ui animate-pulse";

export default function ShellSkeleton() {
  const site = useSiteBrand();
  const { name } = site;

  return (
    <div
      className="min-h-screen flex bg-[var(--color-shell,var(--color-bg))]"
      role="status"
      aria-busy="true"
      aria-label="Loading"
    >
      {/* Menu rail (computers) */}
      <div className="hidden lg:flex fixed inset-y-0 left-0 w-[50px] flex-col items-center gap-4 pt-4 bg-[var(--color-rail,var(--color-bg))]">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className={`${block} w-6 h-6`} />
        ))}
      </div>

      <div className="flex-1 flex flex-col min-w-0 lg:pl-[50px] h-screen overflow-hidden">
        {/* Top bar */}
        <div className="h-14 sm:h-16 flex items-center gap-4 px-3 sm:px-6 bg-[var(--color-topbar,var(--color-bg))]">
          {hasWordmark(site) ? (
            <BrandArt kind="wordmark" className="h-6" />
          ) : (
            <span className="text-lg font-bold font-display text-[var(--color-ink)]">{name}</span>
          )}
          <div className={`${block} hidden sm:block h-9 flex-1 max-w-xl mx-auto`} />
          <div className="ml-auto flex items-center gap-3">
            <div className={`${block} w-8 h-8 !rounded-full`} />
            <div className={`${block} w-8 h-8 !rounded-full`} />
          </div>
        </div>

        <div className="flex-1 px-4 sm:px-6 lg:px-8 py-4">
          <PageSkeleton />
        </div>
      </div>

      {/* Bottom bar (phones) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 h-[68px] flex items-center justify-around px-2 bg-[var(--color-surface)] border-t border-[var(--color-surface-border)]">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <div className={`${block} w-6 h-6`} />
            <div className={`${block} w-10 h-2`} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The shape of a page (title + a list card): shown inside the app frame
 *  while a page's code loads, and inside the full outline above. */
export function PageSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading">
      <div className="hidden sm:flex items-center gap-3">
        <div className={`${block} w-10 h-10`} />
        <div className="space-y-2">
          <div className={`${block} h-5 w-48`} />
          <div className={`${block} h-3 w-72`} />
        </div>
      </div>
      <div className={`${block} h-10 w-full sm:hidden`} />
      <div className="bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] p-4 space-y-4">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className={`${block} w-9 h-9 shrink-0`} />
            <div className="flex-1 space-y-2">
              <div className={`${block} h-3 w-1/3`} />
              <div className={`${block} h-3 w-1/2`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
