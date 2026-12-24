// src/components/bookings/NewBookingButton.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import { AirplaneTilt, CalendarPlus, Key, SteeringWheel, X } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import {
  FloatingButton,
  FloatingDock,
  FloatingMenuRow,
  floatingMenuItem,
  floatingPanel,
} from "@/components/ui/FloatingDock";
import type { NewBookingPrefill } from "@/hooks/bookings/useNewBooking";
import PrimaryActionButton from "@/components/ui/PrimaryActionButton";

import SelfDriveBookingModal from "./SelfDriveBookingModal";
import AirportTransferModal from "./AirportTransferModal";
import ChauffeurBookingModal from "./ChauffeurBookingModal";

type BookingType = "selfdrive" | "airport" | "chauffeur";

interface BookingOption {
  id: BookingType;
  label: string;
  description: string;
  icon: Icon;
}

const BOOKING_OPTIONS: BookingOption[] = [
  { id: "selfdrive", label: "Self-Drive", description: "The client drives themselves", icon: Key },
  { id: "airport", label: "Airport Transfer", description: "Pickup or drop-off service", icon: AirplaneTilt },
  { id: "chauffeur", label: "Chauffeur Service", description: "Weddings & corporate transport", icon: SteeringWheel },
];

/* ──────────────────────────────────────────────────────────────────────
   Shared modal host
────────────────────────────────────────────────────────────────────── */

function BookingModals({
  activeModal,
  onClose,
  prefill,
}: {
  activeModal: BookingType | null;
  onClose: () => void;
  prefill?: NewBookingPrefill;
}) {
  return (
    <>
      <SelfDriveBookingModal isOpen={activeModal === "selfdrive"} onClose={onClose} prefill={prefill} />
      <AirportTransferModal isOpen={activeModal === "airport"} onClose={onClose} prefill={prefill} />
      <ChauffeurBookingModal isOpen={activeModal === "chauffeur"} onClose={onClose} prefill={prefill} />
    </>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Desktop button
────────────────────────────────────────────────────────────────────── */

/**
 * On a car's or client's page, pass `prefill` so that car/client is already chosen.
 * It fills the row on phones unless `fullWidth` says otherwise.
 */
export function NewBookingButton({
  prefill,
  fullWidth = "phone",
  hideCaretOnPhone = false,
}: { prefill?: NewBookingPrefill; fullWidth?: boolean | "phone"; hideCaretOnPhone?: boolean } = {}) {
  const [activeModal, setActiveModal] = useState<BookingType | null>(null);

  return (
    <>
      <PrimaryActionButton
        icon={CalendarPlus}
        fullWidth={fullWidth}
        hideCaretOnPhone={hideCaretOnPhone}
        menu={BOOKING_OPTIONS.map((opt) => ({ ...opt, onSelect: () => setActiveModal(opt.id) }))}
      >
        New Booking
      </PrimaryActionButton>
      <BookingModals activeModal={activeModal} onClose={() => setActiveModal(null)} prefill={prefill} />
    </>
  );
}

/**
 * The three booking types as plain choices plus their windows, for places
 * that offer "New booking" inside another menu (e.g. a car's ⋮ on phones).
 * Render `modals` once on the page.
 */
export function useNewBookingChoices(prefill?: NewBookingPrefill) {
  const [activeModal, setActiveModal] = useState<BookingType | null>(null);
  return {
    options: BOOKING_OPTIONS.map((opt) => ({ ...opt, onSelect: () => setActiveModal(opt.id) })),
    modals: <BookingModals activeModal={activeModal} onClose={() => setActiveModal(null)} prefill={prefill} />,
  };
}

/* ──────────────────────────────────────────────────────────────────────
   Mobile FAB
────────────────────────────────────────────────────────────────────── */

export function NewBookingFab() {
  const [open, setOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<BookingType | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const handleSelect = (type: BookingType) => {
    setOpen(false);
    setActiveModal(type);
  };

  return (
    <>
      <FloatingDock hiddenFrom="lg">
        <div ref={wrapRef} className="flex flex-col items-end gap-3">
          {open && (
            <div role="menu" aria-label="New booking" className={`w-64 ${floatingPanel}`}>
              <p className="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                New booking
              </p>
              {BOOKING_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect(opt.id)}
                  className={floatingMenuItem}
                >
                  <FloatingMenuRow icon={opt.icon} label={opt.label} detail={opt.description} />
                </button>
              ))}
            </div>
          )}
          <FloatingButton
            icon={open ? X : CalendarPlus}
            label={open ? "Close booking options" : "New Booking"}
            onClick={() => setOpen((v) => !v)}
            hasMenu
            expanded={open}
          />
        </div>
      </FloatingDock>

      <BookingModals activeModal={activeModal} onClose={() => setActiveModal(null)} />
    </>
  );
}

export default NewBookingButton;
