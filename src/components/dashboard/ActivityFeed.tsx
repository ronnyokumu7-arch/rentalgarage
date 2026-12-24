// src/components/dashboard/ActivityFeed.tsx
// The list inside the Recent Activity widget (Dashboard and Financials). Shows
// three cards and half of the fourth (so it's clear there's more), then scrolls.
"use client";

import UnifiedActivityCard, { type ActivityData } from "@/components/dashboard/UnifiedActivityCard";
import { MeasuredList } from "@/components/dashboard/WidgetParts";

export default function ActivityFeed({ activities }: { activities: ActivityData[] }) {
  return (
    <MeasuredList count={activities.length}>
      {activities.map((activity) => (
        <UnifiedActivityCard key={activity.id} activity={activity} />
      ))}
    </MeasuredList>
  );
}
