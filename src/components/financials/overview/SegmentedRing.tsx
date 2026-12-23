// src/components/financials/overview/SegmentedRing.tsx
// A ring split into status segments with a big number in the middle (Contract Health, Invoice Status).
"use client";

import { BREAKDOWN_TONE, type BreakdownTone } from "./BreakdownRow";

interface Segment {
  tone: BreakdownTone;
  /** Share of the ring, 0–100. */
  percentage: number;
}

interface SegmentedRingProps {
  segments: Segment[];
  value: string;
  label: string;
}

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function SegmentedRing({ segments, value, label }: SegmentedRingProps) {
  let start = 0;
  const arcs = segments
    .filter((s) => s.percentage > 0)
    .map((s) => {
      const length = (Math.min(s.percentage, 100) / 100) * CIRCUMFERENCE;
      const arc = { tone: s.tone, length, start };
      start += length;
      return arc;
    });

  return (
    <div className="relative w-[150px] h-[150px] mx-auto flex-shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={RADIUS} strokeWidth="10" fill="transparent" className="stroke-surface-hover" />
        {arcs.map((arc) => (
          <circle
            key={arc.tone}
            cx="50"
            cy="50"
            r={RADIUS}
            strokeWidth="10"
            fill="transparent"
            strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
            strokeDashoffset={-arc.start}
            className={`${BREAKDOWN_TONE[arc.tone].stroke} transition-[stroke-dasharray,stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none`}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-ink-primary tabular-nums leading-none">{value}</span>
        <span className="mt-1 text-2xs font-semibold text-ink-muted uppercase tracking-wider">{label}</span>
      </div>
    </div>
  );
}
