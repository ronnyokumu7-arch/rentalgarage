// src/components/dashboard/ActivityFeed.tsx
// The list inside the Recent Activity widget (Dashboard and Financials). Shows
// three cards and half of the fourth (so it's clear there's more), then scrolls.
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import UnifiedActivityCard, { type ActivityData } from "@/components/dashboard/UnifiedActivityCard";

/** Cards fully in view before the list scrolls; the next one shows half. */
const FULL_CARDS = 3;

export default function ActivityFeed({ activities }: { activities: ActivityData[] }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState<number | null>(null);

  // Height = down to the middle of the fourth card, measured (cards differ in height).
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const next = list.children[FULL_CARDS] as HTMLElement | undefined;
      setMaxHeight(next ? next.offsetTop + next.offsetHeight / 2 : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activities.length]);

  return (
    <div
      className="relative overflow-y-auto overscroll-contain custom-scrollbar"
      style={maxHeight ? { maxHeight } : undefined}
    >
      <div ref={listRef} className="space-y-2 p-3">
        {activities.map((activity) => (
          <UnifiedActivityCard key={activity.id} activity={activity} />
        ))}
      </div>
    </div>
  );
}
