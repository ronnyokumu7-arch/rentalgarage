// src/components/booking-detail/BookingPeopleCards.tsx
// The car and the driver on a booking, each linking to their own page.
// (The client is in the header, with the floating contact button.)
import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import { ArrowRight, Car, Speedometer, Phone, SteeringWheel, WarningCircle, WhatsappLogo } from "@phosphor-icons/react";
import { profileRoundButton } from "@/components/my-profile/ProfileMenu";
import StatusBadge from "@/components/ui/StatusBadge";
import { carName } from "@/lib/booking-detail/format";
import { mileageDue } from "@/lib/booking-detail/stage";
import { displayPhone, phoneDigits } from "@/lib/client-profile/format";
import { formatPlate } from "@/lib/fleet/constants";
import { vehicleStatus } from "@/lib/status";
import type { Booking } from "@/lib/types";
import PersonName from "@/components/ui/PersonName";

function Shell({
  id,
  icon: CardIcon,
  title,
  children,
}: {
  id: string;
  icon: Icon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="min-w-0 scroll-mt-24 rounded-ui border border-surface-border bg-surface p-5 shadow-card"
    >
      <div className="flex items-center gap-2 text-ink-muted">
        <CardIcon size={16} weight="bold" aria-hidden="true" />
        <h2 className="text-xs font-semibold uppercase tracking-wider">{title}</h2>
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Contact({ name, phone }: { name: string; phone?: string | null }) {
  const digits = phoneDigits(phone);
  if (!digits) return null;
  return (
    <div className="flex gap-2">
      <a href={`tel:${digits}`} aria-label={`Call ${name}`} title="Call" className={profileRoundButton}>
        <Phone size={18} weight="bold" aria-hidden="true" />
      </a>
      <a
        href={`https://wa.me/${digits.replace("+", "")}`}
        target="_blank"
        rel="noreferrer"
        aria-label={`WhatsApp ${name}`}
        title="WhatsApp"
        className={profileRoundButton}
      >
        <WhatsappLogo size={18} weight="bold" aria-hidden="true" />
      </a>
    </div>
  );
}

const openLink = "mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline";

export function BookingCarCard({ booking }: { booking: Booking }) {
  const v = booking.vehicle;
  return (
    <Shell id="booking-car" icon={Car} title="Car">
      <p className="truncate text-base font-bold text-ink-primary">
        {carName(booking)} {v?.year && <span className="font-semibold text-ink-subtle">{v.year}</span>}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="rounded-ui border border-surface-border bg-surface-sunken px-2 py-0.5 font-mono text-xs font-semibold tracking-wider text-ink-secondary">
          {formatPlate(v?.plate_number ?? booking.vehicle_plate)}
        </span>
        {v?.status && <StatusBadge {...vehicleStatus(v.status)} />}
        {mileageDue(booking) && <StatusBadge tone="warning" icon={Speedometer} label="Mileage to log" />}
      </div>
      <Link href={`/dashboard/fleet/${booking.vehicle_id}`} className={openLink}>
        Open car <ArrowRight size={14} weight="bold" aria-hidden="true" />
      </Link>
    </Shell>
  );
}

/** Self-drive with nobody assigned: there's nothing to show, so the card is left out. */
export function showsDriverCard(booking: Booking): boolean {
  const own = booking as Booking & { client_provided_driver?: boolean; client_driver_name?: string | null };
  return (
    Boolean(booking.driver) ||
    Boolean(own.client_provided_driver && own.client_driver_name) ||
    booking.service_type !== "selfdrive"
  );
}

/** `onAddDriver`: opens Edit booking at the driver box (left out when the booking can't take one). */
export function BookingDriverCard({ booking, onAddDriver }: { booking: Booking; onAddDriver?: () => void }) {
  const driver = booking.driver;
  const own = booking as Booking & {
    client_provided_driver?: boolean;
    client_driver_name?: string | null;
    client_driver_phone?: string | null;
  };
  let body;
  if (driver) {
    body = (
      <>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-ink-primary">
              <PersonName name={driver.full_name} />
            </p>
            <p className="truncate text-sm text-ink-muted">{displayPhone(driver.phone) ?? "No phone added"}</p>
          </div>
          <Contact name={driver.full_name} phone={driver.phone} />
        </div>
        <Link href={`/dashboard/drivers/${driver.id}`} className={openLink}>
          Open driver <ArrowRight size={14} weight="bold" aria-hidden="true" />
        </Link>
      </>
    );
  } else if (own.client_provided_driver && own.client_driver_name) {
    body = (
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-bold text-ink-primary">
            <PersonName name={own.client_driver_name} />
          </p>
          <p className="truncate text-sm text-ink-muted">The client&apos;s own driver</p>
        </div>
        <Contact name={own.client_driver_name} phone={own.client_driver_phone} />
      </div>
    );
  } else {
    body = (
      <>
        <p className="flex items-start gap-2 text-sm text-warning-text">
          <WarningCircle size={18} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0" />
          {onAddDriver ? "No driver assigned yet." : "No driver was assigned."}
        </p>
        {onAddDriver && (
          <button type="button" onClick={onAddDriver} className={openLink}>
            Add a driver <ArrowRight size={14} weight="bold" aria-hidden="true" />
          </button>
        )}
      </>
    );
  }
  return (
    <Shell id="booking-driver" icon={SteeringWheel} title="Driver">
      {body}
    </Shell>
  );
}
