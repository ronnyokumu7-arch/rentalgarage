// src/components/public-docs/PaymentStepHeading.tsx
// A numbered step on the client's payment page: 1 Pay, 2 How much, 3 How you paid.
export default function PaymentStepHeading({ step, title, hint }: { step: number; title: string; hint?: string }) {
  return (
    <div className="mb-3 flex items-start gap-3">
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-brand"
      >
        {step}
      </span>
      <div>
        <h4 className="text-sm font-bold text-ink-primary">
          <span className="sr-only">Step {step}: </span>
          {title}
        </h4>
        {hint && <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>}
      </div>
    </div>
  );
}
