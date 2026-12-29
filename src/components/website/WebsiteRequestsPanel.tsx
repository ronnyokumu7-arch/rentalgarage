// src/components/website/WebsiteRequestsPanel.tsx
// Website → Requests: New / Contacted / Booked / Closed. A request never holds
// a car: call the customer, then make the booking as usual.
"use client";

import { CheckCircle, PhoneCall, Sparkle, Tray, XCircle } from "@phosphor-icons/react/ssr";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import ToolbarBadge from "@/components/ui/ToolbarBadge";
import type { StatusTone, WebsiteRequestStatus } from "@/lib/status";
import { useWebsiteRequests } from "@/hooks/website/useWebsiteRequests";
import WebsiteRequestCard from "./WebsiteRequestCard";

const FILTERS: { id: WebsiteRequestStatus; label: string; tone: StatusTone; icon: typeof Tray }[] = [
  { id: "new", label: "New", tone: "brand", icon: Sparkle },
  { id: "contacted", label: "Contacted", tone: "info", icon: PhoneCall },
  { id: "booked", label: "Booked", tone: "success", icon: CheckCircle },
  { id: "closed", label: "Closed", tone: "neutral", icon: XCircle },
];

const EMPTY: Record<WebsiteRequestStatus, { title: string; description: string }> = {
  new: {
    title: "No new requests",
    description: "When a customer asks for a car on your website, it shows up here and your admins get a notification.",
  },
  contacted: {
    title: "Nobody waiting",
    description: "Requests you've called back are kept here until they book or you close them.",
  },
  booked: { title: "None booked yet", description: "Requests that became bookings are kept here." },
  closed: { title: "None closed", description: "Requests that didn't go ahead are kept here." },
};

export default function WebsiteRequestsPanel() {
  const { status, setStatus, items, counts, loading, savingId, move } = useWebsiteRequests();

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Show requests">
        {FILTERS.map((f) => (
          <ToolbarBadge
            key={f.id}
            label={f.label}
            value={counts[f.id]}
            tone={f.tone}
            icon={f.icon}
            active={status === f.id}
            onClick={() => setStatus(f.id)}
          />
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={Tray} title={EMPTY[status].title} description={EMPTY[status].description} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((request) => (
            <WebsiteRequestCard
              key={request.id}
              request={request}
              saving={savingId === request.id}
              onMove={(r, next) => void move(r.id, next)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
