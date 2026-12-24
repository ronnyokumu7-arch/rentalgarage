"use client";

import { CheckCircle, Money as Banknote } from "@phosphor-icons/react/ssr";
import { useInlineBooking } from "@/hooks/profile/useInlineBooking";
import type { Booking, Task } from "@/lib/types";
import BookingHero from "./booking/BookingHero";
import BookingTripDetails from "./booking/BookingTripDetails";
import TaskContextBar from "../TaskContextBar";
import StatusBadge from "@/components/ui/StatusBadge";
import { copyText } from "@/lib/utils/clipboard";

interface InlineBookingViewerProps {
  booking: Booking;
  task?: Task;
  onRefresh: () => void;
}

export default function InlineBookingViewer({ booking, task, onRefresh }: InlineBookingViewerProps) {
  const {
    isEditing,
    setIsEditing,
    isSaving,
    isActionLoading,
    formData,
    setFormData,
    client,
    vehicle,
    contract,
    handleSave,
    handleAction,
    handleSendContract,
    handleSendInvoice,
  } = useInlineBooking(booking);

  const handleSaveWithRefresh = async () => {
    await handleSave();
    onRefresh();
  };
  const handleActionWithRefresh = async (action: "confirm" | "activate" | "complete" | "cancel" | "no_show") => {
    await handleAction(action);
    onRefresh();
  };

  const onSendContractWrapper = async () => {
    const url = await handleSendContract();
    if (url) await copyText(url);
  };

  const onSendInvoiceWrapper = async () => {
    const url = await handleSendInvoice();
    if (url) await copyText(url);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto custom-scrollbar relative bg-[var(--color-surface)]">
      {/* 1. HERO SECTION */}
      <BookingHero
        booking={booking}
        client={client}
        vehicle={vehicle}
        contract={contract}
        isEditing={isEditing}
        isSaving={isSaving}
        isActionLoading={isActionLoading}
        onEdit={() => setIsEditing(true)}
        onCancelEdit={() => setIsEditing(false)}
        onSave={handleSaveWithRefresh}
        onAction={handleActionWithRefresh}
        onSendInvoice={onSendInvoiceWrapper}
        onSendContract={onSendContractWrapper}
      />

      {/* 2. TASK CONTEXT BAR */}
      {task && <TaskContextBar task={task} />}

      {/* 3. TRIP DETAILS + CONTRACT TRACKER */}
      <div className="px-3.5 sm:px-6 py-3.5 sm:py-5">
        <BookingTripDetails
          isEditing={isEditing}
          formData={formData}
          setFormData={setFormData}
          contractStatus={contract?.status}
        />
      </div>

      {/* 4. TOTAL AMOUNT FOOTER */}
      <div className="px-3.5 sm:px-6 pb-3.5 sm:pb-6 mt-auto">
        <div className="flex items-center justify-between p-3 sm:p-4 rounded-ui sm:rounded-ui bg-[var(--color-surface-hover)]/30 border border-[var(--color-surface-border)]">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-ui sm:rounded-ui bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-center text-emerald-500 shadow-xs shrink-0">
              <Banknote size={18} className="sm:w-[22px] sm:h-[22px] shrink-0" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-3xs sm:text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-widest mb-0.5 truncate">
                Total Amount
              </p>
              <p className="text-base sm:text-xl font-bold text-[var(--color-ink)] leading-tight truncate">
                KES {Number(formData.total_amount).toLocaleString()}
              </p>
            </div>
          </div>

          {contract?.status === "signed" && (
            <span className="hidden sm:inline-flex shrink-0">
              <StatusBadge label="Paid & signed" tone="success" icon={CheckCircle} />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
