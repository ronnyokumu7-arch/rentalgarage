// src/lib/utils/clipboard.ts
// The one place the app writes to the clipboard. Use this, not navigator.clipboard.
// Fails (throws) the same way navigator.clipboard.writeText does, so callers keep
// their own "Couldn't copy" handling. For a button that shows "Copied" for a
// moment, use the useCopyToClipboard hook, which calls this.

/** Copies text. Falls back to a hidden text box where the Clipboard API is
 *  missing or refused (plain http, some in-app browsers). Throws if both fail. */
export async function copyText(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Refused (no focus, permissions): try the fallback below.
    }
  }
  if (typeof document === "undefined") throw new Error("Copy is not available here");

  const box = document.createElement("textarea");
  box.value = text;
  box.setAttribute("readonly", "");
  box.className = "fixed top-0 left-0 opacity-0 pointer-events-none";
  document.body.appendChild(box);
  box.select();
  const ok = document.execCommand("copy");
  box.remove();
  if (!ok) throw new Error("Copy failed");
}
