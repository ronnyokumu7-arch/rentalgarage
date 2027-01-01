// src/lib/car-share/preview.ts
// The picture in a shared link's preview (WhatsApp, Facebook, X, Telegram…).
// A small 1200×630 JPEG made by the server from the cover photo; a car with no
// photo falls back to the site's own preview picture, so a link never shows the
// wrong brand or nothing at all.
import type { Metadata } from "next";
import { headers } from "next/headers";
import { siteBrandForHost } from "@/lib/site-brand";

type OgImages = NonNullable<NonNullable<Metadata["openGraph"]>["images"]>;

export function previewImages(photoUrl: string | null, alt: string): { og: OgImages; twitter: string[] } | null {
  if (photoUrl) {
    return {
      og: [{ url: photoUrl, secureUrl: photoUrl, width: 1200, height: 630, type: "image/jpeg", alt }],
      twitter: [photoUrl],
    };
  }
  const site = siteBrandForHost(headers().get("x-forwarded-host") ?? headers().get("host"));
  if (!site.image) return null;
  return { og: [{ ...site.image, width: 1200, height: 630 }], twitter: [site.image.url] };
}
