// src/components/car-share/SharedCarGone.tsx
// A shared car or catalogue link that no longer works (new link made, car archived or
// uninsured), or a page that failed to load.
"use client";

import { ArrowClockwise, Car } from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";

export default function SharedCarGone({ title, message, retry }: { title?: string; message: string; retry: boolean }) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-surface-sunken px-6">
      <div className="max-w-sm text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-ui bg-primary-muted text-primary-text">
          <Car size={28} weight="duotone" aria-hidden="true" />
        </span>
        <p className="mt-4 font-display text-xl font-bold text-ink-primary">
          {title ?? (retry ? "This page didn't load" : "This car isn't available")}
        </p>
        <p className="mt-2 text-sm text-ink-muted">{message}</p>
        {retry && (
          <Button className="mt-5" variant="secondary" icon={ArrowClockwise} onClick={() => window.location.reload()}>
            Try again
          </Button>
        )}
      </div>
    </main>
  );
}
