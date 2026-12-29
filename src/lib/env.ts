// src/lib/env.ts
// Checked by hand (no zod): this file is in every screen, and zod alone
// added ~170 KB to each of them.

// Only `next dev` on your own computer may fall back to the live backend.
// Every real build (Vercel production, previews, any copy of the project)
// must set NEXT_PUBLIC_API_URL itself, so a copy without it fails to build
// instead of quietly talking to the live server.
const DEV_FALLBACK_API_URL = "https://rental-manager-backend-live.onrender.com/api/v1";

// Next.js only puts NEXT_PUBLIC_* values into browser code when they are
// written out in full like this; reading the whole process.env object
// gives the browser nothing. An empty value counts as unset.
const nodeEnv = process.env.NODE_ENV;
const apiUrl = process.env.NEXT_PUBLIC_API_URL || (nodeEnv === "development" ? DEV_FALLBACK_API_URL : undefined);

type NodeEnv = "development" | "test" | "production";

function isValidUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

if (!isValidUrl(apiUrl)) {
  console.error("❌ Invalid environment variables:", { NEXT_PUBLIC_API_URL: ["Missing or not a valid URL"] });
  throw new Error(
    "NEXT_PUBLIC_API_URL is missing or not a valid URL. Set it in this project's environment variables (Vercel: Settings → Environment Variables) for every environment you build."
  );
}

export const env: { NEXT_PUBLIC_API_URL: string; NODE_ENV: NodeEnv } = {
  NEXT_PUBLIC_API_URL: apiUrl,
  NODE_ENV: nodeEnv === "test" || nodeEnv === "production" ? nodeEnv : "development",
};
