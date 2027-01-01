// src/app/catalogue/[code]/opengraph-image.tsx
// The picture in a catalogue link's preview: up to three cover photos side by
// side, with the agency, how many cars and the lowest daily price over a dark
// fade. next/og takes only inline styles (no `inset`) and no woff2 fonts; the
// colours are plain black and white, so no brand colour is hard-coded here.
import { ImageResponse } from "next/og";
import { fetchSharedCatalogue, sharedPhotoUrl } from "@/lib/api/carShare";
import { catalogueSummary } from "@/lib/car-share/format";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Cars for hire";
export const revalidate = 300;

async function dataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "image/jpeg";
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: { code: string } }) {
  const view = await fetchSharedCatalogue(params.code, { signal: AbortSignal.timeout(3000) }).catch(() => null);
  const withPhotos = (view?.cars ?? []).filter((c) => c.photo_count > 0).slice(0, 3);
  const covers = (
    await Promise.all(withPhotos.map(async (c) => ({ key: c.code, src: await dataUrl(sharedPhotoUrl(c.code, 1)) })))
  ).filter((x): x is { key: string; src: string } => Boolean(x.src));
  const summary = view ? catalogueSummary(view) : null;
  const full = { position: "absolute" as const, top: 0, left: 0, width: "100%", height: "100%" };

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#111" }}>
      <div style={{ ...full, display: "flex" }}>
        {covers.map(({ key, src }) => (
          // eslint-disable-next-line @next/next/no-img-element -- next/og draws plain <img> only
          <img
            key={key}
            src={src}
            alt=""
            width={1200 / covers.length}
            height={630}
            style={{ width: `${100 / covers.length}%`, height: "100%", objectFit: "cover" }}
          />
        ))}
      </div>
      <div
        style={{
          ...full,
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
        <div style={{ fontSize: 68, lineHeight: 1.1, display: "flex" }}>{view?.agency.name ?? "Cars for hire"}</div>
        <div style={{ fontSize: 40, marginTop: 14, display: "flex" }}>
          {summary ? summary.line.replace(/^(\d+ cars?)/, "$1 for hire") : "See the cars"}
        </div>
      </div>
    </div>,
    size
  );
}
