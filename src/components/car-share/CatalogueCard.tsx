// src/components/car-share/CatalogueCard.tsx
// One car in a shared catalogue: cover photo, name, year and type, and the
// daily price (or "Price on request"). Tapping opens the car's own page.
import Link from "next/link";
import { Car } from "@phosphor-icons/react/ssr";
import { sharedPhotoUrl, type CatalogueCard as Card } from "@/lib/api/carShare";
import { kes } from "@/lib/car-share/format";
import { bodyTypeLabel } from "@/lib/fleet/body-types";

export default function CatalogueCard({ card, catalogueCode }: { card: Card; catalogueCode: string }) {
  const name = `${card.make} ${card.model}`;
  const facts = [card.year, bodyTypeLabel(card.body_type), card.seats ? `${card.seats} seats` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/car/${card.code}?c=${catalogueCode}`}
      className="group block overflow-hidden rounded-ui border border-surface-border bg-surface shadow-card transition-shadow hover:shadow-md"
    >
      <div className="aspect-[4/3] overflow-hidden bg-surface-sunken">
        {card.photo_count > 0 ? (
          // eslint-disable-next-line @next/next/no-img-element -- served by the API for this link, not by Next
          <img
            src={sharedPhotoUrl(card.code, 1)}
            alt={name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-ink-faint">
            <Car size={40} weight="duotone" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-sm font-bold leading-snug text-ink-primary">{name}</p>
        <p className="mt-0.5 truncate text-xs text-ink-muted">{facts}</p>
        <p className="mt-2 text-sm font-semibold text-ink-primary">
          {card.ask_for_price || card.daily_rate == null ? (
            <span className="text-ink-secondary">Price on request</span>
          ) : (
            <>
              {kes(card.daily_rate)} <span className="text-xs font-medium text-ink-muted">a day</span>
            </>
          )}
        </p>
      </div>
    </Link>
  );
}
