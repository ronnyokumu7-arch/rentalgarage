// src/app/car/[code]/layout.tsx
// The preview chat apps show for a shared car link: "Toyota Prado 2021 ·
// KES 14,500 a day", the agency's name, and the picture made in
// opengraph-image.tsx (the cover photo with the same words on it).
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fetchSharedCar } from "@/lib/api/carShare";
import { previewTitle } from "@/lib/car-share/format";

// Long enough for a warm server, short enough that a chat app still gets a preview.
const PREVIEW_TIMEOUT_MS = 2500;

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  // Shared links are for the people they're sent to, not for search results.
  const robots = { index: false, follow: false };
  try {
    const view = await fetchSharedCar(params.code, {
      signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
      next: { revalidate: 300 },
    });
    const title = previewTitle(view);
    const description = `From ${view.agency.name}. See the photos and ask for this car.`;
    return {
      title: { absolute: title },
      description,
      robots,
      openGraph: { type: "website", siteName: view.agency.name, title, description },
      twitter: { card: "summary_large_image", title, description },
    };
  } catch {
    return { title: "Car for hire", description: "See the photos and ask for this car.", robots };
  }
}

export default function SharedCarLayout({ children }: { children: ReactNode }) {
  return children;
}
