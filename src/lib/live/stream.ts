// src/lib/live/stream.ts
// Reads one Server-Sent Events stream with fetch, so it can send a Bearer
// token (the browser's EventSource cannot). Reconnects by itself.
import type { LiveChange } from "./status";

export type LiveMessage =
  { type: "ready" } | { type: "changes"; changes: LiveChange[] } | { type: "resync" } | { type: "expired" };

export type LiveStreamOptions = {
  url: string;
  /** The Bearer token for this viewer, or null for a public link. */
  getToken: () => string | null;
  /** Called when `usedToken` was rejected or ran out: resolve true once a fresh one is stored. */
  renewToken?: (usedToken: string | null) => Promise<boolean>;
  onMessage: (message: LiveMessage) => void;
  onConnectedChange: (connected: boolean) => void;
};

const MAX_BACKOFF_MS = 30_000;

function parse(block: string): LiveMessage | null {
  const data = block
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trimStart())
    .join("\n");
  if (!data) return null;
  try {
    const body = JSON.parse(data) as Record<string, unknown>;
    if (body.ready) return { type: "ready" };
    if (body.resync) return { type: "resync" };
    if (body.expired) return { type: "expired" };
    if (Array.isArray(body.changes)) return { type: "changes", changes: body.changes as LiveChange[] };
  } catch {
    // A broken message is skipped; the next one carries on.
  }
  return null;
}

/** Opens the stream and keeps it open until the returned function is called. */
export function openLiveStream(options: LiveStreamOptions): () => void {
  let stopped = false;
  let controller: AbortController | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let backoff = 1_000;
  let usedToken: string | null = null;

  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, ms);
    });

  async function readOnce(): Promise<"again" | "renew" | "stop"> {
    controller = new AbortController();
    const token = options.getToken();
    usedToken = token;
    const headers: Record<string, string> = { Accept: "text/event-stream" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(options.url, {
      headers,
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
    });
    if (response.status === 401 || response.status === 403) return options.renewToken ? "renew" : "stop";
    if (response.status === 404) return "stop";
    if (!response.ok || !response.body) return "again";

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let outcome: "again" | "renew" = "again";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
      let end = buffer.indexOf("\n\n");
      while (end !== -1) {
        const message = parse(buffer.slice(0, end));
        buffer = buffer.slice(end + 2);
        end = buffer.indexOf("\n\n");
        if (!message) continue;
        if (message.type === "ready") {
          backoff = 1_000;
          options.onConnectedChange(true);
        }
        if (message.type === "expired") outcome = options.renewToken ? "renew" : "again";
        options.onMessage(message);
      }
    }
    return outcome;
  }

  async function run() {
    while (!stopped) {
      let outcome: "again" | "renew" | "stop" = "again";
      try {
        outcome = await readOnce();
      } catch {
        outcome = "again";
      }
      options.onConnectedChange(false);
      if (stopped || outcome === "stop") return;
      if (outcome === "renew" && options.renewToken) {
        const renewed = await options.renewToken(usedToken).catch(() => false);
        if (!renewed) {
          await wait(MAX_BACKOFF_MS);
          continue;
        }
        backoff = 1_000;
        continue;
      }
      await wait(backoff + Math.random() * 500);
      backoff = Math.min(backoff * 2, MAX_BACKOFF_MS);
    }
  }

  void run();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    controller?.abort();
    options.onConnectedChange(false);
  };
}
