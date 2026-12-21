// src/lib/date-input.ts
// Helpers for native date fields.

/** Open the calendar on tap. Some mobile browsers won't open it from a styled date field. */
export function openDatePicker(input: HTMLInputElement) {
  try {
    input.showPicker?.();
  } catch {
    // Not allowed here (e.g. already open); the browser's own behaviour takes over.
  }
}
