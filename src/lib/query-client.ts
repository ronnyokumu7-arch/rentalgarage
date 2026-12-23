import { QueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { LIVE_FALLBACK_MS, isLiveConnected } from "@/lib/live/status";

const makeQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Live changes arrive from the server (see components/live/LiveSync),
        // so cached data counts as current for a while.
        staleTime: 30 * 1000,

        // Keep data in cache for 5 minutes even if not actively used
        gcTime: 5 * 60 * 1000,

        // Coming back to the tab or the network re-checks stale data quietly.
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,

        // Safety net: re-check every minute only while the live stream is down.
        refetchInterval: () => (isLiveConnected() ? false : LIVE_FALLBACK_MS),
        refetchIntervalInBackground: false,

        // ✅ Smart retry: skip auth errors, retry network errors up to 3 times
        retry: (failureCount, error: unknown) => {
          if (error instanceof AxiosError) {
            const status = error.response?.status;

            // Never retry auth/permission errors
            if (status === 401 || status === 403 || status === 404) {
              return false;
            }

            // Never retry rate limits
            if (status === 429) {
              return false;
            }
          }

          // Retry other errors (network, 5xx) up to 3 times
          return failureCount < 3;
        },

        // ✅ Retry delay: exponential backoff (1s, 2s, 4s)
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      },
      mutations: {
        // Mutations (POST/PUT/DELETE) also respect the same retry logic
        retry: (failureCount, error: unknown) => {
          if (error instanceof AxiosError) {
            const status = error.response?.status;
            if (status === 401 || status === 403 || status === 404 || status === 429) {
              return false;
            }
          }
          return failureCount < 3;
        },
      },
    },
  });
};

let browserQueryClient: QueryClient | undefined = undefined;

export function getQueryClient() {
  if (typeof window === "undefined") {
    // Server: always make a new query client (prevents RSC data leaks)
    return makeQueryClient();
  } else {
    // Browser: make a new query client if we don't already have one
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
}
