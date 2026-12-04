const recentMessages = new Map<string, number>();
const DEDUPE_WINDOW_MS = 500;

/** Prevent the API response bridge and a legacy local catch from stacking the same copy. */
export function claimToastMessage(message: string, type: string): boolean {
  const now = Date.now();
  const key = `${type}:${message}`;
  const lastShownAt = recentMessages.get(key);
  if (lastShownAt !== undefined && now - lastShownAt < DEDUPE_WINDOW_MS) return false;

  recentMessages.set(key, now);
  for (const [key, shownAt] of recentMessages) {
    if (now - shownAt >= DEDUPE_WINDOW_MS) recentMessages.delete(key);
  }
  return true;
}
