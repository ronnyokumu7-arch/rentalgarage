"use client";

import { useState } from "react";
import { CalendarDots as CalendarDays, X, Check, CaretLeft, CaretRight } from "@phosphor-icons/react/ssr";
import { inputClass, labelClass } from "./constants";
import OverlayPortal from "@/components/ui/OverlayPortal";

/**
 * ✅ MODAL-BASED DATE+TIME PICKER — 12-hour clock with AM/PM.
 *
 * Flow: click input → modal → pick date → set time (1–12 + AM/PM) → Save.
 * Internally everything is stored/emitted as 24h "YYYY-MM-DDTHH:mm"
 * (backend contract unchanged); only the editing UI is 12h.
 *
 * Date selection uses an inline calendar so it does not depend on a native
 * picker popup opening from inside the modal.
 * Future bookings clamp past times to now. Backdated bookings preserve the
 * entered time. End times at or before pickup are rejected to preserve duration.
 */
export default function PremiumDateAndTimePicker({
  value,
  onChange,
  label,
  required = false,
  floor,
  exclusiveFloor = false,
  allowPast = false,
  mustBePast = false,
}: {
  value: string;
  onChange: (localDatetime: string) => void;
  label: string;
  required?: boolean;
  floor?: string;
  exclusiveFloor?: boolean;
  allowPast?: boolean;
  mustBePast?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftDate, setDraftDate] = useState<string>("");
  const [draftHour, setDraftHour] = useState<string>("9"); // 1–12
  const [draftMinute, setDraftMinute] = useState<string>("00");
  const [draftMeridiem, setDraftMeridiem] = useState<"AM" | "PM">("AM");
  const [dateError, setDateError] = useState("");
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const pad = (n: number) => String(n).padStart(2, "0");

  // ── 12h ⇄ 24h conversions ────────────────────────────────────────
  const to12 = (h24: number): { h12: number; meridiem: "AM" | "PM" } => {
    const meridiem = h24 >= 12 ? "PM" : "AM";
    let h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    return { h12, meridiem };
  };

  const to24 = (h12: number, meridiem: "AM" | "PM"): number => {
    let h = h12 % 12;
    if (meridiem === "PM") h += 12;
    return h;
  };

  const parseValue = (iso: string) => {
    if (!iso) return { date: "", h12: "9", minute: "00", meridiem: "AM" as "AM" | "PM" };
    const d = new Date(iso);
    if (isNaN(d.getTime())) return { date: "", h12: "9", minute: "00", meridiem: "AM" as "AM" | "PM" };
    const { h12, meridiem } = to12(d.getHours());
    return {
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      h12: String(h12),
      minute: pad(d.getMinutes()),
      meridiem,
    };
  };

  const openModal = () => {
    const { date, h12, minute, meridiem } = parseValue(value);
    setDraftDate(date);
    const focusDate = date ? new Date(`${date}T00:00:00`) : new Date();
    setViewMonth(new Date(focusDate.getFullYear(), focusDate.getMonth(), 1));
    setDraftHour(h12);
    setDraftMinute(minute);
    setDraftMeridiem(meridiem);
    setDateError("");
    setIsOpen(true);
  };

  // ── Date/time constraints ────────────────────────────────────────
  const floorDate = floor ? new Date(floor) : null;
  const snap = (d: Date): Date => {
    if (allowPast) return d;
    const nowMinute = new Date();
    nowMinute.setSeconds(0, 0);
    return d < nowMinute ? nowMinute : d;
  };

  const saveAndClose = () => {
    if (!draftDate) return;
    const h24 = to24(Math.min(12, Math.max(1, parseInt(draftHour) || 12)), draftMeridiem);
    const m = Math.min(59, Math.max(0, parseInt(draftMinute) || 0));
    const combined = new Date(`${draftDate}T${pad(h24)}:${pad(m)}:00`);
    if (mustBePast && combined >= new Date()) {
      setDateError("Choose a date and time that has already passed.");
      return;
    }
    if (exclusiveFloor && floorDate && combined <= floorDate) {
      setDateError("Choose a return time after the pickup time.");
      return;
    }
    const snapped = snap(combined);
    onChange(
      `${snapped.getFullYear()}-${pad(snapped.getMonth() + 1)}-${pad(snapped.getDate())}T${pad(snapped.getHours())}:${pad(snapped.getMinutes())}`
    );
    setIsOpen(false);
  };

  const cancelAndClose = () => setIsOpen(false);

  // Display value for the input (12h, human-friendly)
  const displayValue = (() => {
    if (!value) return "";
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  })();

  const refDay = exclusiveFloor && floorDate ? floorDate : new Date();
  const minDate =
    allowPast && !exclusiveFloor
      ? undefined
      : `${refDay.getFullYear()}-${pad(refDay.getMonth() + 1)}-${pad(refDay.getDate())}`;
  const today = new Date();
  const maxDate = mustBePast
    ? `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
    : undefined;
  const minimumDate = minDate ? new Date(`${minDate}T00:00:00`) : null;
  const maximumDate = maxDate ? new Date(`${maxDate}T00:00:00`) : null;
  const monthStart = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
  const calendarStart = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1 - monthStart.getDay());
  const calendarDays = Array.from({ length: 42 }, (_, index) => {
    const day = new Date(calendarStart);
    day.setDate(calendarStart.getDate() + index);
    return day;
  });
  const previousMonthLastDay = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 0);
  const canNavigateToPreviousMonth = !minimumDate || previousMonthLastDay >= minimumDate;
  const nextMonthFirstDay = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1);
  const canNavigateToNextMonth = !maximumDate || nextMonthFirstDay <= maximumDate;
  const selectedDate = draftDate ? new Date(`${draftDate}T00:00:00`) : null;

  const timeInputClass =
    "px-3 py-2.5 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-bg)] text-[var(--color-ink)] text-center text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30 focus:border-[var(--color-primary)] transition-all";

  return (
    <div>
      <label className={labelClass}>
        {label} {required && <span className="text-[var(--color-danger)]">*</span>}
      </label>
      <div className="relative">
        <CalendarDays
          size={16}
          className="absolute left-3 top-3 text-[var(--color-ink-subtle)] pointer-events-none z-10"
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={openModal}
          className={`${inputClass} text-left cursor-pointer hover:bg-[var(--color-surface-hover)] transition-colors`}
        >
          {displayValue || "Select date & time..."}
        </button>
      </div>

      {/* ── MODAL ── */}
      {isOpen && (
        <OverlayPortal onClose={cancelAndClose}>
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50"
            onClick={cancelAndClose}
          >
            <div
              className="relative max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-2xl animate-in fade-in zoom-in-95 animate-duration-200"
              onClick={(event) => event.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-surface-border)]">
                <h3 className="text-base font-bold text-[var(--color-ink)]">{label}</h3>
                <button
                  onClick={cancelAndClose}
                  className="p-1.5 rounded-ui hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              {/* Body */}
              <div className="p-4 sm:p-6 space-y-5">
                {/* Step 1: Date */}
                <div>
                  <label className="text-xs font-semibold text-[var(--color-ink-muted)] mb-2 block">Date</label>
                  <div className="rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-bg)] p-3 sm:p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
                        disabled={!canNavigateToPreviousMonth}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
                        aria-label="Previous month"
                      >
                        <CaretLeft size={18} aria-hidden="true" />
                      </button>
                      <div className="text-sm font-bold text-[var(--color-ink)]" aria-live="polite">
                        {viewMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
                        disabled={!canNavigateToNextMonth}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)]"
                        aria-label="Next month"
                      >
                        <CaretRight size={18} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((weekday) => (
                        <div
                          key={weekday}
                          className="py-1 text-2xs font-semibold uppercase text-[var(--color-ink-muted)]"
                        >
                          {weekday}
                        </div>
                      ))}
                      {calendarDays.map((day) => {
                        const dayValue = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
                        const isDisabled = (!!minimumDate && day < minimumDate) || (!!maximumDate && day > maximumDate);
                        const isSelected = !!selectedDate && dayValue === draftDate;
                        const isCurrentMonth = day.getMonth() === viewMonth.getMonth();
                        const isToday = day.toDateString() === new Date().toDateString();
                        return (
                          <button
                            key={dayValue}
                            type="button"
                            disabled={isDisabled}
                            aria-label={day.toLocaleDateString("en-US", { dateStyle: "full" })}
                            aria-pressed={isSelected}
                            onClick={() => {
                              setDraftDate(dayValue);
                              setDateError("");
                              if (!isCurrentMonth) setViewMonth(new Date(day.getFullYear(), day.getMonth(), 1));
                            }}
                            className={`h-10 min-w-0 rounded-ui text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-25 ${
                              isSelected
                                ? "bg-[var(--color-primary)] font-bold text-white"
                                : isCurrentMonth
                                  ? "text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]"
                                  : "text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)]"
                            } ${isToday && !isSelected ? "ring-1 ring-[var(--color-primary)]" : ""}`}
                          >
                            {day.getDate()}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Step 2: Time (12h + AM/PM) */}
                <div>
                  <label className="text-xs font-semibold text-[var(--color-ink-muted)] mb-2 block">Time</label>
                  <div className="flex items-center gap-2">
                    {/* Hour 1–12 */}
                    <select
                      value={draftHour}
                      onChange={(e) => setDraftHour(e.target.value)}
                      className={`${timeInputClass} w-20 cursor-pointer`}
                      aria-label="Hour"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                        <option key={h} value={String(h)}>
                          {h}
                        </option>
                      ))}
                    </select>

                    <span className="text-2xl font-bold text-[var(--color-ink-muted)]">:</span>

                    {/* Minute 00–59 */}
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={draftMinute}
                      onChange={(e) => setDraftMinute(pad(Math.min(59, Math.max(0, parseInt(e.target.value) || 0))))}
                      className={`${timeInputClass} w-20`}
                      aria-label="Minute"
                    />

                    {/* AM / PM segmented toggle */}
                    <div className="flex rounded-ui border border-[var(--color-surface-border)] overflow-hidden ml-1">
                      {(["AM", "PM"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDraftMeridiem(m)}
                          className={`px-3 py-2.5 text-sm font-bold transition-colors ${
                            draftMeridiem === m
                              ? "bg-[var(--color-primary)] text-white"
                              : "bg-[var(--color-bg)] text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)]"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {dateError && (
                <p className="px-6 pb-3 text-sm text-[var(--color-danger)]" role="alert">
                  {dateError}
                </p>
              )}

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--color-surface-border)] bg-[var(--color-bg)]/50 rounded-b-ui">
                <button
                  type="button"
                  onClick={cancelAndClose}
                  className="px-4 py-2 rounded-ui text-sm font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveAndClose}
                  disabled={!draftDate}
                  className="flex items-center gap-2 px-5 py-2 rounded-ui text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] shadow-lg shadow-[var(--color-primary)]/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                >
                  <Check size={16} aria-hidden="true" />
                  Save
                </button>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}
    </div>
  );
}
