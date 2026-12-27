/**
 * Centralized confirmation: every "are you sure?" in the app goes through here
 * and shows the app's own dialog (components/ui/ConfirmHost, mounted once in the
 * root layout). Always awaited:
 *
 *   if (!(await confirmAction("Are you sure you want to void this invoice?"))) return;
 *
 * The question becomes the dialog's title and the rest its explanation.
 * Destructive words (void, delete, archive, suspend…) make it a red danger dialog.
 * If the dialog host isn't on screen, the browser's own box is used instead, so a
 * confirmation is never skipped.
 */
export type ConfirmOptions = {
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

export type ConfirmRequest = {
  message: string;
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
};

let showDialog: ((request: ConfirmRequest) => void) | null = null;

/** Used by ConfirmHost only. */
export function registerConfirmHost(show: (request: ConfirmRequest) => void): () => void {
  showDialog = show;
  return () => {
    if (showDialog === show) showDialog = null;
  };
}

export function confirmAction(message: string, options: ConfirmOptions = {}): Promise<boolean> {
  if (!showDialog) {
    // eslint-disable-next-line no-alert
    return Promise.resolve(window.confirm(message));
  }
  const show = showDialog;
  return new Promise((resolve) => show({ message, options, resolve }));
}

const DANGER_WORDS: [RegExp, string][] = [
  [/\bvoid\b/i, "Void"],
  [/\bdelete\b/i, "Delete"],
  [/\barchive\b/i, "Archive"],
  [/\bsuspend\b/i, "Suspend"],
  [/\bretire\b/i, "Retire"],
  [/\bdeactivate\b/i, "Deactivate"],
  [/\bremove\b/i, "Remove"],
  [/\bno-show\b/i, "Mark as no-show"],
  [/\bcancel\b/i, "Yes, cancel"],
];

/** Splits a message into the dialog's parts: the question is the title. */
export function confirmDialogParts(message: string, options: ConfirmOptions = {}) {
  const sentences = message.trim().split(/(?<=[.?!])\s+/);
  const questionAt = sentences.findIndex((s) => s.endsWith("?"));
  const title = options.title ?? (questionAt >= 0 ? sentences[questionAt] : "Please confirm");
  const body = questionAt >= 0 ? sentences.filter((_, i) => i !== questionAt).join(" ") : message;
  const dangerMatch = DANGER_WORDS.find(([word]) => word.test(title));
  const danger = options.danger ?? Boolean(dangerMatch);
  return {
    title,
    body,
    danger,
    confirmLabel: options.confirmLabel ?? (danger && dangerMatch ? dangerMatch[1] : "Confirm"),
    cancelLabel: options.cancelLabel ?? "Go back",
  };
}
