/**
 * Page memory: the last list a page showed, so coming back to the page shows
 * it at once while a fresh copy loads quietly behind it.
 *
 * Safety rules:
 * - Kept in this browser tab's memory only. Never written to the device
 *   (no localStorage / sessionStorage), and gone when the tab closes or reloads.
 * - Wiped whenever the signed-in person changes (sign-in, sign-out, another
 *   account): auth-context calls forgetPageMemory(). One agency's data can
 *   never show for another.
 */
const memory = new Map<string, unknown>();

export function recallPage<T>(key: string): T | undefined {
  return memory.get(key) as T | undefined;
}

export function rememberPage<T>(key: string, value: T): void {
  memory.set(key, value);
}

export function forgetPageMemory(): void {
  memory.clear();
}
