// src/lib/bookings/earlyEnd.ts
// Reasons for ending a running trip early. Values mirror the backend's EarlyEndReason.
import type { EarlyEndReason } from "@/lib/types";

export interface EarlyEndOption {
  value: EarlyEndReason;
  label: string;
  /** What this reason means for the trip, shown under the picker. */
  hint: string;
}

export const EARLY_END_OPTIONS: EarlyEndOption[] = [
  {
    value: "vehicle_change",
    label: "Client wants a different car",
    hint: "Every day started counts as a full day. Start a new booking for the other car after ending this one.",
  },
  {
    value: "client_ended_early",
    label: "Client returned the car early",
    hint: "Every day started counts as a full day.",
  },
  {
    value: "vehicle_fault",
    label: "Car fault or breakdown",
    hint: "For a partner's car, the last unfinished day counts only if 12 hours or more of it have passed.",
  },
  {
    value: "other",
    label: "Other",
    hint: "Every day started counts as a full day. Add a note so the team knows why.",
  },
];

export const earlyEndLabel = (reason?: EarlyEndReason | null) =>
  EARLY_END_OPTIONS.find((option) => option.value === reason)?.label ?? null;
