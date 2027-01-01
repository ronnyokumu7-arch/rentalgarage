// src/components/car-share/SharedCarRequestSheet.tsx
// "Ask for this car": dates, where, and how to reach them. It goes to the
// agency's Website requests; nothing is booked and the car isn't held.
"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle, PaperPlaneTilt } from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";
import BottomSheet from "@/components/ui/BottomSheet";
import PhoneField from "@/components/forms/PhoneField";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import { sendSharedCarRequest, type SharedCar } from "@/lib/api/carShare";
import { carName } from "@/lib/car-share/format";

interface Props {
  open: boolean;
  onClose: () => void;
  code: string;
  view: SharedCar;
}

/** "2027-01-05T10:00" as the visitor's own clock means it. */
const toIso = (local: string) => new Date(local).toISOString();

export default function SharedCarRequestSheet({ open, onClose, code, view }: Props) {
  const [withDriver, setWithDriver] = useState(false);
  const [pickupAt, setPickupAt] = useState("");
  const [returnAt, setReturnAt] = useState("");
  const [place, setPlace] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const datesWrong = Boolean(pickupAt && returnAt && returnAt <= pickupAt);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending || datesWrong) return;
    setSending(true);
    setError(null);
    try {
      await sendSharedCarRequest(code, {
        service: withDriver ? "with_driver" : "self_drive",
        pickup_at: toIso(pickupAt),
        return_at: toIso(returnAt),
        pickup_place: place,
        full_name: name,
        phone,
        email: email || undefined,
        message: message || undefined,
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} label={`Ask for the ${carName(view.car)}`}>
      {sent ? (
        <div className="flex flex-col items-center px-2 pb-4 pt-2 text-center">
          <CheckCircle size={48} weight="fill" className="text-success" aria-hidden="true" />
          <p className="mt-3 font-display text-lg font-bold text-ink-primary">Request sent</p>
          <p className="mt-1 text-sm text-ink-muted">
            {view.agency.name} will call you on the number you gave to confirm the car and the price.
          </p>
          <Button className="mt-5" fullWidth variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4 pb-2">
          <div>
            <p className="font-display text-lg font-bold text-ink-primary">Ask for this car</p>
            <p className="text-sm text-ink-muted">
              {carName(view.car)} {view.car.year} · {view.agency.name} will call you back.
            </p>
          </div>

          {view.car.with_driver && (
            <div className="grid grid-cols-2 gap-1 rounded-ui border border-surface-border bg-surface-sunken p-1">
              {[
                { on: false, label: "Self-drive" },
                { on: true, label: "With a driver" },
              ].map((o) => (
                <button
                  key={o.label}
                  type="button"
                  aria-pressed={withDriver === o.on}
                  onClick={() => setWithDriver(o.on)}
                  className={`rounded-ui py-2 text-sm font-semibold transition-colors ${
                    withDriver === o.on ? "bg-surface text-ink-primary shadow-card" : "text-ink-muted"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Pick up"
              type="datetime-local"
              required
              value={pickupAt}
              onChange={(e) => setPickupAt(e.target.value)}
            />
            <TextField
              label="Return"
              type="datetime-local"
              required
              min={pickupAt || undefined}
              value={returnAt}
              onChange={(e) => setReturnAt(e.target.value)}
              error={datesWrong ? "Return after pick-up" : undefined}
            />
          </div>
          <TextField
            label="Where do you need it?"
            required
            minLength={2}
            maxLength={160}
            placeholder="e.g. JKIA, Westlands"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
          />
          <TextField
            label="Your name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <PhoneField label="Phone" required value={phone} onChange={setPhone} />
          <TextField
            label="Email (optional)"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextAreaField
            label="Message (optional)"
            maxLength={1000}
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          {error && (
            <p role="alert" className="rounded-ui bg-danger-bg px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" fullWidth icon={PaperPlaneTilt} loading={sending} disabled={datesWrong}>
            Send request
          </Button>
          <p className="text-center text-xs text-ink-faint">Nothing is booked until {view.agency.name} confirms.</p>
        </form>
      )}
    </BottomSheet>
  );
}
