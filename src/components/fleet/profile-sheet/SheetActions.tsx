// src/components/fleet/profile-sheet/SheetActions.tsx
// What you can do with the car from its sheet. One main button that fits its
// state (book it, view its trip, activate, reactivate, restore), a row of quick
// actions, and Archive / Retire kept small at the bottom.
import type { ElementType } from "react";
import {
  ArrowCounterClockwise,
  ArrowRight,
  CalendarPlus,
  Car,
  FileText,
  PencilSimple,
  ShieldCheck,
  Speedometer,
  Wrench,
} from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";
import PrimaryActionButton, { type PrimaryActionOption } from "@/components/ui/PrimaryActionButton";
import type { Booking, Vehicle } from "@/lib/types";

export interface SheetActionHandlers {
  /** The booking types; choosing one opens its window with this car picked. */
  bookingOptions: PrimaryActionOption[];
  onViewTrip: (booking: Booking) => void;
  onStatus: (action: "activate" | "reactivate" | "restore" | "maintenance") => void;
  onUpdateKm: () => void;
  onEdit: () => void;
  onProfile: (section?: "documents" | "photos") => void;
  onArchive: () => void;
  onRetire: () => void;
}

interface Quick {
  label: string;
  icon: ElementType;
  onClick: () => void;
}

function QuickTile({ label, icon: Icon, onClick }: Quick) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 rounded-ui border border-surface-border bg-surface px-1 py-2.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover active:scale-[0.98]"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-ui bg-primary-muted text-primary">
        <Icon size={17} aria-hidden="true" />
      </span>
      {label}
    </button>
  );
}

export default function SheetActions({
  vehicle,
  currentTrip,
  handlers,
}: {
  vehicle: Vehicle;
  currentTrip: Booking | null;
  handlers: SheetActionHandlers;
}) {
  const h = handlers;
  const { status, is_archived: archived } = vehicle;
  const retired = status === "retired";
  const onTrip = status === "rented";

  const edit: Quick = { label: "Edit", icon: PencilSimple, onClick: h.onEdit };
  const profile: Quick = { label: "Full profile", icon: Car, onClick: () => h.onProfile() };
  const documents: Quick = { label: "Documents", icon: FileText, onClick: () => h.onProfile("documents") };
  const updateKm: Quick = { label: "Update km", icon: Speedometer, onClick: h.onUpdateKm };
  const toGarage: Quick = { label: "To garage", icon: Wrench, onClick: () => h.onStatus("maintenance") };

  const quick: Quick[] = archived
    ? [profile]
    : retired
      ? [documents, profile]
      : onTrip || status === "pending_activation"
        ? [edit, documents, profile]
        : status === "maintenance"
          ? [updateKm, edit, profile]
          : [updateKm, toGarage, edit, profile];

  const main = (() => {
    if (archived)
      return (
        <Button fullWidth icon={ArrowCounterClockwise} onClick={() => h.onStatus("restore")}>
          Restore car
        </Button>
      );
    if (retired) return null;
    if (status === "pending_activation")
      return (
        <Button fullWidth icon={ShieldCheck} onClick={() => h.onStatus("activate")}>
          Activate car
        </Button>
      );
    if (status === "maintenance")
      return (
        <Button fullWidth icon={ShieldCheck} onClick={() => h.onStatus("reactivate")}>
          Back on the road
        </Button>
      );
    if (onTrip)
      return (
        <div className="space-y-2">
          {currentTrip && (
            <Button
              fullWidth
              trailing={<ArrowRight size={16} weight="bold" aria-hidden="true" />}
              onClick={() => h.onViewTrip(currentTrip)}
            >
              View trip
            </Button>
          )}
          <PrimaryActionButton fullWidth icon={CalendarPlus} menu={h.bookingOptions}>
            Book for later dates
          </PrimaryActionButton>
        </div>
      );
    return (
      <PrimaryActionButton fullWidth icon={CalendarPlus} menu={h.bookingOptions}>
        Book this car
      </PrimaryActionButton>
    );
  })();

  return (
    <div className="mt-4">
      {main}
      <div
        className={`mt-2 grid gap-2 ${quick.length === 4 ? "grid-cols-4" : quick.length === 3 ? "grid-cols-3" : quick.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}
      >
        {quick.map((q) => (
          <QuickTile key={q.label} {...q} />
        ))}
      </div>
      {/* Kept small and apart so they aren't tapped by mistake. Not while the car is out. */}
      {!archived && !onTrip && (
        <div className="mt-4 flex justify-center gap-8 text-sm font-semibold">
          <button
            type="button"
            onClick={h.onArchive}
            className="py-1 text-ink-muted transition-colors hover:text-ink-primary"
          >
            Archive
          </button>
          {!retired && (
            <button
              type="button"
              onClick={h.onRetire}
              className="py-1 text-danger-text transition-colors hover:opacity-80"
            >
              Retire
            </button>
          )}
        </div>
      )}
    </div>
  );
}
