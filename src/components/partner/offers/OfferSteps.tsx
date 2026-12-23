// src/components/partner/offers/OfferSteps.tsx
// How adding a car works, in four short steps.
import { CheckCircle, Files, ListNumbers, PaperPlaneTilt, PencilSimpleLine, type Icon } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";

const STEPS: { icon: Icon; title: string; text: string }[] = [
  { icon: PencilSimpleLine, title: "Tell us about the car", text: "Make, model, year, plate and mileage." },
  { icon: Files, title: "Add insurance and inspection", text: "The policy, its expiry, and both documents." },
  { icon: PaperPlaneTilt, title: "Send it for review", text: "Your agency checks it and may ask for changes." },
  {
    icon: CheckCircle,
    title: "Start earning",
    text: "Once accepted, your agency sets your daily rate and gets it ready.",
  },
];

export default function OfferSteps() {
  return (
    <PortalCard icon={ListNumbers} title="How it works" description="No logbook needed.">
      <ol className="space-y-5">
        {STEPS.map(({ icon: StepIcon, title, text }, i) => (
          <li key={title} className="flex gap-4">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-ui bg-primary-subtle text-primary">
              <StepIcon size={18} weight="duotone" aria-hidden="true" />
              <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-2xs font-bold text-on-brand">
                {i + 1}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink-primary">{title}</p>
              <p className="text-xs text-ink-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </PortalCard>
  );
}
