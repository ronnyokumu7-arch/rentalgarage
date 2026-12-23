// src/components/booking-detail/BookingContactButton.tsx
// A floating button (bottom right) to reach the client: call, WhatsApp or email.
// Lives in the shared floating dock, so it sits where every floating button sits.
"use client";

import { useEffect, useRef, useState } from "react";
import type { Icon } from "@phosphor-icons/react";
import { ChatCircleDots, EnvelopeSimple, PhoneCall, WhatsappLogo, X } from "@phosphor-icons/react";
import {
  FloatingButton,
  FloatingDock,
  FloatingMenuRow,
  floatingMenuItem,
  floatingPanel,
} from "@/components/ui/FloatingDock";
import { clientName } from "@/lib/booking-detail/format";
import { displayPhone, phoneDigits } from "@/lib/client-profile/format";
import type { Booking } from "@/lib/types";

interface Option {
  icon: Icon;
  label: string;
  detail: string;
  href: string;
  external?: boolean;
}

export default function BookingContactButton({ booking }: { booking: Booking }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const name = clientName(booking);
  const first = name.split(" ")[0];
  const phone = booking.client?.phone ?? booking.client_phone;
  const digits = phoneDigits(phone);
  const email = booking.client?.email;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const options: Option[] = [];
  if (digits) {
    options.push({
      icon: PhoneCall,
      label: `Call ${first}`,
      detail: displayPhone(phone) ?? phone ?? "",
      href: `tel:${digits}`,
    });
    options.push({
      icon: WhatsappLogo,
      label: "WhatsApp",
      detail: "Opens a chat",
      href: `https://wa.me/${digits.replace("+", "")}`,
      external: true,
    });
  }
  if (email) options.push({ icon: EnvelopeSimple, label: "Email", detail: email, href: `mailto:${email}` });
  if (options.length === 0) return null;

  return (
    <FloatingDock>
      <div ref={ref} className="flex flex-col items-end gap-3">
        {open && (
          <div role="menu" aria-label={`Contact ${name}`} className={`w-64 ${floatingPanel}`}>
            <p className="truncate px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {name}
            </p>
            {options.map(({ icon, label, detail, href, external }) => (
              <a
                key={label}
                role="menuitem"
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer" : undefined}
                onClick={() => setOpen(false)}
                className={floatingMenuItem}
              >
                <FloatingMenuRow icon={icon} label={label} detail={detail} />
              </a>
            ))}
          </div>
        )}
        <FloatingButton
          icon={open ? X : ChatCircleDots}
          label={open ? "Close contact options" : `Contact ${first}`}
          onClick={() => setOpen((v) => !v)}
          hasMenu
          expanded={open}
        />
      </div>
    </FloatingDock>
  );
}
