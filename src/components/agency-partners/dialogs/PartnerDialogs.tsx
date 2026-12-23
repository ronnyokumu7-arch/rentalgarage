// src/components/agency-partners/dialogs/PartnerDialogs.tsx
// Renders whichever dialog is open on the partner page.
"use client";

import AccessLinkDialog from "@/components/agency-partners/dialogs/AccessLinkDialog";
import ApproveCarOfferModal from "@/components/agency-partners/dialogs/ApproveCarOfferModal";
import CarOfferNoteModal from "@/components/agency-partners/dialogs/CarOfferNoteModal";
import AssignVehicleModal from "@/components/agency-partners/dialogs/AssignVehicleModal";
import CancelContractModal from "@/components/agency-partners/dialogs/CancelContractModal";
import ChangeEmailModal from "@/components/agency-partners/dialogs/ChangeEmailModal";
import ChangeRateModal from "@/components/agency-partners/dialogs/ChangeRateModal";
import EditPartnerModal from "@/components/agency-partners/dialogs/EditPartnerModal";
import EndAgreementModal from "@/components/agency-partners/dialogs/EndAgreementModal";
import PaperContractModal from "@/components/agency-partners/dialogs/PaperContractModal";
import ReactivateDialog from "@/components/agency-partners/dialogs/ReactivateDialog";
import RecordDeductionModal from "@/components/agency-partners/dialogs/RecordDeductionModal";
import RecordPayoutModal from "@/components/agency-partners/dialogs/RecordPayoutModal";
import RemoveVehicleDialog from "@/components/agency-partners/dialogs/RemoveVehicleDialog";
import ReverseEntryModal from "@/components/agency-partners/dialogs/ReverseEntryModal";
import SuspendPartnerModal from "@/components/agency-partners/dialogs/SuspendPartnerModal";
import TimeOffApproveDialog from "@/components/agency-partners/dialogs/TimeOffApproveDialog";
import TimeOffNoteModal from "@/components/agency-partners/dialogs/TimeOffNoteModal";
import type { PartnerDialogs as Dialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import type { PartnerDetail } from "@/lib/agency-partners/types";

export default function PartnerDialogs({ detail, dialogs }: { detail: PartnerDetail; dialogs: Dialogs }) {
  const { dialog, close } = dialogs;
  const { partner } = detail;
  if (!dialog) return null;

  switch (dialog.kind) {
    case "edit":
      return <EditPartnerModal partner={partner} onClose={close} />;
    case "email":
      return <ChangeEmailModal partner={partner} onClose={close} />;
    case "suspend":
      return <SuspendPartnerModal partner={partner} onClose={close} />;
    case "reactivate":
      return <ReactivateDialog partner={partner} onClose={close} />;
    case "access":
      return <AccessLinkDialog partner={partner} onClose={close} />;
    case "paperContract":
      return <PaperContractModal partner={partner} live={detail.agreement?.status === "active"} onClose={close} />;
    case "paperAddendum":
      return (
        <PaperContractModal
          partner={partner}
          live
          addendum
          leaseEndsOn={detail.agreement?.lease_ends_on ?? null}
          onClose={close}
        />
      );
    case "cancelContract":
      return <CancelContractModal partner={partner} contract={dialog.contract} onClose={close} />;
    case "end":
      return <EndAgreementModal detail={detail} onClose={close} />;
    case "assign":
      return <AssignVehicleModal partner={partner} onClose={close} />;
    case "rate":
      return (
        <ChangeRateModal
          partner={partner}
          vehicle={dialog.vehicle}
          live={detail.agreement?.status === "active"}
          onClose={close}
        />
      );
    case "remove":
      return (
        <RemoveVehicleDialog
          partner={partner}
          vehicle={dialog.vehicle}
          live={detail.agreement?.status === "active"}
          onClose={close}
        />
      );
    case "payout":
      return <RecordPayoutModal detail={detail} onClose={close} />;
    case "deduction":
      return <RecordDeductionModal detail={detail} onClose={close} />;
    case "reverse":
      return <ReverseEntryModal partnerId={partner.id} entry={dialog.entry} onClose={close} />;
    case "approveTimeOff":
      return <TimeOffApproveDialog partner={partner} request={dialog.request} onClose={close} />;
    case "declineTimeOff":
      return <TimeOffNoteModal mode="decline" partner={partner} request={dialog.request} onClose={close} />;
    case "releaseTimeOff":
      return <TimeOffNoteModal mode="release" partner={partner} request={dialog.request} onClose={close} />;
    case "approveCar":
      return <ApproveCarOfferModal partner={partner} offer={dialog.offer} onClose={close} />;
    case "carChanges":
      return <CarOfferNoteModal mode="changes" partner={partner} offer={dialog.offer} onClose={close} />;
    case "declineCar":
      return <CarOfferNoteModal mode="decline" partner={partner} offer={dialog.offer} onClose={close} />;
  }
}
