// src/components/partner/dashboard/PartnerWelcomeCard.tsx
// Placeholder until Stage 3 adds vehicles, trips, earnings and payouts.
import { Car } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";

export default function PartnerWelcomeCard() {
  return (
    <EmptyState
      icon={Car}
      title="Your vehicles will appear here"
      description="Once your agency links your vehicles, you'll see where they're going, when they're back, and what they're earning you."
    />
  );
}
