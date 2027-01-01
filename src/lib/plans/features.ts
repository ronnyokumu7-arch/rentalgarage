// src/lib/plans/features.ts
// Paid features and the plans they belong to, ready for the store.
//
// Launch promotion (user, 2026-12-30 and 2027-01-01): every agency gets every
// feature free for now, but each feature keeps its plan label so that turning
// PROMOTION off later puts the plans back in charge. Same idea as the backend's
// document_templates.PROMOTION for contract templates.
//
// This only decides what the app shows. Anything that must be refused for real
// (a public share link, for example) is checked again on the server.

export type PlanFeature =
  /** Swipe through all of a car's photos and open them full screen. Free: the cover photo only. */
  | "car_gallery"
  /** A public link to one car, to share on WhatsApp, Facebook, Instagram. */
  | "car_share_link"
  /** A public link listing all the agency's shareable cars. */
  | "car_catalogue";

const PAID: readonly string[] = ["pro", "enterprise"];

export const FEATURE_PLANS: Record<PlanFeature, readonly string[]> = {
  car_gallery: PAID,
  car_share_link: PAID,
  car_catalogue: PAID,
};

/** Everyone gets every feature while this is on. */
export const PROMOTION = true;

/** Whether an agency on `plan` gets `feature`. Pass the agency's plan once PROMOTION is off. */
export function hasFeature(feature: PlanFeature, plan?: string | null): boolean {
  if (PROMOTION) return true;
  return FEATURE_PLANS[feature].includes((plan ?? "").trim().toLowerCase());
}
