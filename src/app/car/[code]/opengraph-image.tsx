// src/app/car/[code]/opengraph-image.tsx
// The picture in a shared car's link preview (WhatsApp, Facebook, Instagram):
// the cover photo, with the car, its daily price and the agency over a dark fade.
// Drawn by next/og, which only takes inline styles; the colours are plain
// black and white over the photo, so no brand colour is hard-coded here.
// next/og reads only ttf/otf/woff fonts and the app ships woff2, so the text uses
// next/og's own font; size and the dark fade carry it.
import { ImageResponse } from "next/og";
import { fetchSharedCar, sharedPhotoUrl } from "@/lib/api/carShare";
import { carName, kes } from "@/lib/car-share/format";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A car for hire";
export const revalidate = 300;

async function coverDataUrl(code: string): Promise<string | null> {
  try {
    const res = await fetch(sharedPhotoUrl(code, 1), { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "image/jpeg";
    const bytes = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: { code: string } }) {
  const view = await fetchSharedCar(params.code, { signal: AbortSignal.timeout(3000) }).catch(() => null);
  const cover = view && view.photo_count > 0 ? await coverDataUrl(params.code) : null;
  const daily = view ? kes(view.prices?.daily_rate) : null;

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#111" }}>
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element -- next/og draws plain <img> only
        <img
          src={cover}
          alt=""
          width={1200}
          height={630}
          style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundImage:
            "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.7) 32%, rgba(0,0,0,0.2) 62%, rgba(0,0,0,0) 80%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 52,
          display: "flex",
          flexDirection: "column",
          color: "#fff",
          textShadow: "0 2px 12px rgba(0,0,0,0.6)",
        }}
      >
        <div style={{ fontSize: 30, opacity: 0.85, display: "flex" }}>{view?.agency.name ?? "Car hire"}</div>
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1, marginTop: 6, display: "flex" }}>
          {view ? `${carName(view.car)} ${view.car.year}` : "A car for hire"}
        </div>
        <div style={{ fontSize: 40, fontWeight: 600, marginTop: 14, display: "flex" }}>
          {daily ? `${daily} a day` : "Ask for the price"}
        </div>
      </div>
    </div>,
    size
  );
}
