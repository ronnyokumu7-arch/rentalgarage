"use client";

import Modal from "@/components/ui/Modal";
import type { NewBookingPrefill } from "@/hooks/bookings/useNewBooking";
import AirportTransferForm from "./AirportTransferForm";

interface AirportTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefill?: NewBookingPrefill;
}

export default function AirportTransferModal({ isOpen, onClose, prefill }: AirportTransferModalProps) {
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Airport Transfer Booking"
      size="xl" // ✅ Gives the 2-column form plenty of breathing room on desktop
    >
      {/* Pass formId so the Modal's footer button can trigger submission */}
      <AirportTransferForm onClose={onClose} prefill={prefill} />
    </Modal>
  );
}
