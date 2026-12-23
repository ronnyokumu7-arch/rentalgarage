// src/components/booking-detail/BookingStageBar.tsx
// Booked → Confirmed → Contract signed → Money in → On trip → Returned → Closed,
// with one line saying what to do next. On a phone it shrinks to the current
// stage and a slim progress bar, so nothing scrolls sideways.
import { Check, XCircle } from "@phosphor-icons/react";
import type { Stage } from "@/lib/booking-detail/stage";

interface Props {
  stages: Stage[];
  why: string | null;
  cancelled: boolean;
}

export default function BookingStageBar({ stages, why, cancelled }: Props) {
  const current = stages.findIndex((s) => !s.done);
  const doneCount = stages.filter((s) => s.done).length;
  const here = cancelled ? null : (stages[current] ?? null);

  return (
    <section
      aria-label="Booking progress"
      className="min-w-0 rounded-ui border border-surface-border bg-surface px-5 py-4 shadow-card sm:px-6"
    >
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-ink-primary">
            {cancelled ? (
              "Cancelled"
            ) : here ? (
              <>
                <span className="font-normal text-ink-muted">Next stage: </span>
                {here.label}
              </>
            ) : (
              "Closed"
            )}
          </p>
          <p className="shrink-0 text-xs text-ink-muted">
            {doneCount} of {stages.length} done
          </p>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1" aria-hidden="true">
          {stages.map((stage, i) => (
            <span
              key={stage.key}
              className={`h-1.5 rounded-full ${
                stage.done ? "bg-success" : !cancelled && i === current ? "bg-primary" : "bg-surface-sunken"
              }`}
            />
          ))}
        </div>
      </div>
      <ol className="hidden flex-wrap items-center gap-1 sm:flex">
        {stages.map((stage, i) => {
          const isCurrent = !cancelled && i === current;
          return (
            <li key={stage.key} className="flex min-w-0 shrink-0 items-center gap-1">
              <span
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  stage.done
                    ? "border-success-border bg-success-bg text-success-text"
                    : isCurrent
                      ? "border-primary bg-primary-subtle text-primary"
                      : "border-surface-border bg-surface-sunken text-ink-subtle"
                }`}
                aria-current={isCurrent ? "step" : undefined}
              >
                {stage.done && <Check size={12} weight="bold" aria-hidden="true" />}
                {stage.label}
              </span>
              {i < stages.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`h-px w-4 sm:w-6 ${stage.done ? "bg-success" : "bg-surface-border"}`}
                />
              )}
            </li>
          );
        })}
      </ol>
      {cancelled ? (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-danger-text">
          <XCircle size={16} weight="fill" aria-hidden="true" />
          This booking was cancelled.
        </p>
      ) : (
        why && (
          <p className="mt-3 text-sm text-ink-muted">
            <span className="font-semibold text-ink-primary">Next: </span>
            {why}
          </p>
        )
      )}
    </section>
  );
}
