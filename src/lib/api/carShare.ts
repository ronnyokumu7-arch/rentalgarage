// src/lib/api/carShare.ts
// Share links for single cars.
//   Staff (signed in): get, make, "Ask for price", new link.
//   Public (anyone with the link): the car's page, its photos, a request.
// The public page never gets a plate, VIN, owner or client; the server decides.
import apiClient from "@/lib/api-client";
import { env } from "@/lib/env";

export interface ShareLink {
  code: string;
  hide_price: boolean;
  created_at: string;
}

export interface ShareLinkState {
  link: ShareLink | null;
  /** Why this car can't be shared right now (archived, uninsured…), or null. */
  blocked_reason: string | null;
}

export const carShareApi = {
  get: (vehicleId: number) => apiClient.get<ShareLinkState>(`/vehicles/${vehicleId}/share-link`).then((r) => r.data),
  /** The car's link, made the first time. */
  create: (vehicleId: number) => apiClient.post<ShareLink>(`/vehicles/${vehicleId}/share-link`).then((r) => r.data),
  setHidePrice: (vehicleId: number, hide_price: boolean) =>
    apiClient.patch<ShareLink>(`/vehicles/${vehicleId}/share-link`, { hide_price }).then((r) => r.data),
  /** A new link; the old one stops working at once. */
  renew: (vehicleId: number) =>
    apiClient.post<ShareLink>(`/vehicles/${vehicleId}/share-link/renew`).then((r) => r.data),
};

/** The public page address for a code, on whichever site the agency uses (white-label included). */
export function shareUrl(code: string, origin = typeof window === "undefined" ? "" : window.location.origin) {
  return `${origin}/car/${code}`;
}

// ─── Public side ─────────────────────────────────────────────────────────────

export interface SharedCar {
  agency: { name: string; logo_url: string | null; phone: string | null };
  car: {
    make: string;
    model: string;
    year: number;
    body_type: string | null;
    seats: number | null;
    transmission: string | null;
    fuel_type: string | null;
    features: string[];
    airport_transfer: boolean;
    with_driver: boolean;
  };
  ask_for_price: boolean;
  prices: {
    daily_rate: number | null;
    monthly_rate: number | null;
    chauffeur_daily_rate: number | null;
    deposit: number | null;
  } | null;
  photo_count: number;
}

export interface SharedCarRequest {
  service: "self_drive" | "with_driver";
  pickup_place: string;
  pickup_at: string;
  return_at: string;
  full_name: string;
  phone: string;
  email?: string;
  message?: string;
}

const base = (code: string) => `${env.NEXT_PUBLIC_API_URL}/share/cars/${encodeURIComponent(code)}`;

/** Photo `n` (1 = the cover). A plain address: no sign-in needed. */
export const sharedPhotoUrl = (code: string, n: number) => `${base(code)}/photos/${n}`;

/** The link-preview picture: the cover at 1200×630, a small JPEG chat apps accept. */
export const sharedCarPreviewUrl = (code: string) => `${base(code)}/preview.jpg`;

export class SharedCarError extends Error {
  constructor(
    message: string,
    public gone: boolean
  ) {
    super(message);
  }
}

async function readError(res: Response): Promise<SharedCarError> {
  const data = await res.json().catch(() => null);
  const message = typeof data?.message === "string" ? data.message : "Something went wrong. Please try again.";
  return new SharedCarError(message, res.status === 410 || res.status === 404);
}

export async function fetchSharedCar(code: string, init?: RequestInit & { next?: { revalidate: number } }) {
  const res = await fetch(base(code), init);
  if (!res.ok) throw await readError(res);
  return (await res.json()) as SharedCar;
}

export async function sendSharedCarRequest(code: string, body: SharedCarRequest) {
  const res = await fetch(`${base(code)}/enquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await readError(res);
}

// ─── The catalogue: every car the agency may share ───────────────────────────

export interface CatalogueLink {
  code: string;
  created_at: string;
  /** How many cars the catalogue shows right now. */
  cars: number;
}

export const carCatalogueApi = {
  /** The agency's catalogue link, made the first time. */
  getOrMake: () => apiClient.post<CatalogueLink>("/car-catalogue/link").then((r) => r.data),
  /** A new link; the old one stops working at once. */
  renew: () => apiClient.post<CatalogueLink>("/car-catalogue/link/renew").then((r) => r.data),
};

export function catalogueUrl(code: string, origin = typeof window === "undefined" ? "" : window.location.origin) {
  return `${origin}/catalogue/${code}`;
}

/** The catalogue's link-preview picture: up to three covers side by side, 1200×630 JPEG. */
export const cataloguePreviewUrl = (code: string) =>
  `${env.NEXT_PUBLIC_API_URL}/share/catalogue/${encodeURIComponent(code)}/preview.jpg`;

export interface CatalogueCard {
  /** The car's own share code: /car/{code}. */
  code: string;
  make: string;
  model: string;
  year: number;
  body_type: string | null;
  seats: number | null;
  transmission: string | null;
  ask_for_price: boolean;
  daily_rate: number | null;
  photo_count: number;
}

export interface SharedCatalogue {
  agency: SharedCar["agency"];
  cars: CatalogueCard[];
}

export async function fetchSharedCatalogue(code: string, init?: RequestInit & { next?: { revalidate: number } }) {
  const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/share/catalogue/${encodeURIComponent(code)}`, init);
  if (!res.ok) throw await readError(res);
  return (await res.json()) as SharedCatalogue;
}
