// src/lib/env.ts
import { z } from "zod";

const envSchema = z.object({
  // Must be a proper URL; falls back to the live backend if unset
  NEXT_PUBLIC_API_URL: z
    .string()
    .url()
    .default("https://rental-manager-backend-live.onrender.com/api/v1"),
    
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

// Next.js only puts NEXT_PUBLIC_* values into browser code when they are
// written out in full like this; reading the whole process.env object
// gives the browser nothing, so it would always fall back to the default.
// An empty value counts as unset so it can't break the app on load.
const parsed = envSchema.safeParse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || undefined,
  NODE_ENV: process.env.NODE_ENV,
});

if (!parsed.success) {
  console.error(
    "❌ Invalid environment variables:",
    parsed.error.flatten().fieldErrors
  );
  throw new Error("Invalid environment variables. Check your .env file.");
}

export const env = parsed.data;