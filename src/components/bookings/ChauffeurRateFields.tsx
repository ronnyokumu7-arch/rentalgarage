"use client";

// The two per-day rates of a chauffeur booking (user decisions 2027-01-01 and 2027-01-02):
// the car's rate, prefilled from the car, and the driver's fee, prefilled from the driver.
// A car rate lower than the car's rate on file goes on the invoice as a discount; a
// higher one is simply the price. The driver fee is always the agreed fee.
// Empty box = the rate on file.

interface ChauffeurRateFieldsProps {
  /** What is typed ("" = the rate on file). */
  carRate: string;
  driverRate: string;
  /** The car's and the driver's own rates, when known. */
  carFile: number | null;
  driverFile: number | null;
  /** The client's own driver: no fee. */
  ownDriver: boolean;
  onCarRate: (value: string) => void;
  onDriverRate: (value: string) => void;
  currency?: string;
  inputClass: string;
}

const money = (value: number) => Math.round(value).toLocaleString();

/** Whole shillings only: digits, no commas. */
export const isWholeAmount = (value: string) => /^\d*$/.test(value.trim());

export default function ChauffeurRateFields({
  carRate,
  driverRate,
  carFile,
  driverFile,
  ownDriver,
  onCarRate,
  onDriverRate,
  currency = "KES",
  inputClass,
}: ChauffeurRateFieldsProps) {
  const car = carRate.trim() === "" ? carFile : Number(carRate);
  const off = carFile != null && car != null && isWholeAmount(carRate) ? carFile - car : 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
        Car rate per day ({currency})
        <input
          inputMode="numeric"
          value={carRate}
          placeholder={carFile != null ? String(Math.round(carFile)) : ""}
          onChange={(event) => onCarRate(event.target.value)}
          className={`${inputClass} mt-1.5`}
        />
        <span className="mt-1 block text-2xs font-normal text-[var(--color-ink-muted)]">
          {!isWholeAmount(carRate)
            ? "Whole shillings, no commas."
            : off > 0
              ? `${currency} ${money(off)} a day off the car's rate, shown as a discount.`
              : carFile != null
                ? `The car's rate is ${currency} ${money(carFile)} a day.`
                : "Choose a car first."}
        </span>
      </label>
      {ownDriver ? (
        <div className="text-xs font-semibold text-[var(--color-ink-muted)]">
          Driver fee
          <p className="mt-1.5 rounded-ui border border-[var(--color-surface-border)] px-3 py-2.5 text-sm font-normal text-[var(--color-ink-muted)]">
            The client&apos;s own driver: no fee.
          </p>
        </div>
      ) : (
        <label className="block text-xs font-semibold text-[var(--color-ink-muted)]">
          Driver fee per day ({currency})
          <input
            inputMode="numeric"
            value={driverRate}
            placeholder={driverFile != null ? String(Math.round(driverFile)) : ""}
            onChange={(event) => onDriverRate(event.target.value)}
            className={`${inputClass} mt-1.5`}
          />
          <span className="mt-1 block text-2xs font-normal text-[var(--color-ink-muted)]">
            {!isWholeAmount(driverRate)
              ? "Whole shillings, no commas."
              : driverFile != null
                ? `The driver's fee is ${currency} ${money(driverFile)} a day.`
                : "Choose a driver first."}
          </span>
        </label>
      )}
    </div>
  );
}
