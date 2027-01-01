// src/lib/car-share/format.ts
// Wording for the public shared-car page: prices, the car's facts, WhatsApp.
import type { SharedCar, SharedCatalogue } from "@/lib/api/carShare";
import { getWhatsAppNumber } from "@/components/client/mobile/helpers";
import { bodyTypeLabel } from "@/lib/fleet/body-types";
import type { Vehicle } from "@/lib/types";

/** Whole shillings, no cents: "KES 14,500". */
export function kes(amount: number | null | undefined): string | null {
  if (amount == null) return null;
  return `KES ${Math.round(amount).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;
}

export function carName(car: SharedCar["car"]): string {
  return `${car.make} ${car.model}`;
}

const GEARBOX: Record<string, string> = { automatic: "Automatic", manual: "Manual" };
const FUEL: Record<string, string> = { petrol: "Petrol", diesel: "Diesel", hybrid: "Hybrid", electric: "Electric" };

/** The short facts under the name: "SUV", "7 seats", "Automatic", "Diesel". */
export function carFacts(car: SharedCar["car"]): string[] {
  return [
    bodyTypeLabel(car.body_type),
    car.seats ? `${car.seats} seats` : null,
    car.transmission ? GEARBOX[car.transmission] : null,
    car.fuel_type ? FUEL[car.fuel_type] : null,
  ].filter((x): x is string => Boolean(x));
}

/** A WhatsApp chat with the agency, the car and its link already typed. */
export function whatsAppLink(view: SharedCar, pageUrl: string): string | null {
  const number = getWhatsAppNumber(view.agency.phone);
  if (!number) return null;
  const text = `Hi ${view.agency.name}, I'm interested in the ${carName(view.car)} ${view.car.year}: ${pageUrl}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** The preview line chat apps show: "Toyota Prado 2021 · KES 14,500 a day". */
export function previewTitle(view: SharedCar): string {
  const name = `${carName(view.car)} ${view.car.year}`;
  const daily = kes(view.prices?.daily_rate);
  return daily ? `${name} · ${daily} a day` : name;
}

/** "MAWINGU CAR HIRE · 8 cars for hire" and "8 cars, from KES 3,500 a day". */
export function catalogueSummary(view: SharedCatalogue): { title: string; line: string } {
  const n = view.cars.length;
  const count = `${n} ${n === 1 ? "car" : "cars"}`;
  const prices = view.cars.map((c) => c.daily_rate).filter((p): p is number => p != null);
  const from = prices.length ? kes(Math.min(...prices)) : null;
  return {
    title: `${view.agency.name} · ${count} for hire`,
    line: from ? `${count}, from ${from} a day` : count,
  };
}

/** Cars the app offers to share: active ones, even while out or in the garage.
 *  The server has the last word (it also needs valid insurance). */
export function isShareable(vehicle: Pick<Vehicle, "is_archived" | "status">): boolean {
  return !vehicle.is_archived && ["available", "rented", "maintenance"].includes(vehicle.status);
}
