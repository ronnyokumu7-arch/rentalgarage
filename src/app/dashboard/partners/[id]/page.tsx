// src/app/dashboard/partners/[id]/page.tsx
// One partner: account, contract, agreement, offered cars, cars, time off, this cycle's statement and transactions.
"use client";

import { useParams } from "next/navigation";
import SkeletonCard from "@/components/ui/SkeletonCard";
import AgreementCard from "@/components/agency-partners/detail/AgreementCard";
import ContractCard from "@/components/agency-partners/detail/ContractCard";
import PartnerDetailHeader from "@/components/agency-partners/detail/PartnerDetailHeader";
import PartnerCarOffersCard from "@/components/agency-partners/detail/PartnerCarOffersCard";
import PartnerProfileCard from "@/components/agency-partners/detail/PartnerProfileCard";
import PartnerTimeOffCard from "@/components/agency-partners/detail/PartnerTimeOffCard";
import PartnerVehiclesCard from "@/components/agency-partners/detail/PartnerVehiclesCard";
import StatementCard from "@/components/agency-partners/detail/StatementCard";
import TransactionsCard from "@/components/agency-partners/transactions/TransactionsCard";
import PartnerDialogs from "@/components/agency-partners/dialogs/PartnerDialogs";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAgencyPartner } from "@/hooks/agency-partners/useAgencyPartner";
import { usePartnerContracts } from "@/hooks/agency-partners/usePartnerContracts";
import { usePartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { carChangeBlock } from "@/lib/agency-partners/car-changes";
import { signedContract } from "@/lib/partner-contract/format";

export default function PartnerDetailPage() {
  const params = useParams<{ id: string }>();
  const partnerId = Number(params.id);
  const { detail, loading, notFound, failed, retry, isAdmin, ready } = useAgencyPartner(partnerId);
  const dialogs = usePartnerDialogs();
  const contracts = usePartnerContracts(partnerId);

  useSetPageHeader(detail?.partner.full_name ?? "Partner", "Agreement, cars and payouts");

  if (ready && !isAdmin) return <PartnersGate reason="not-admin" />;
  if (notFound) return <PartnersGate reason="not-found" />;
  if (failed) return <PartnersGate reason="failed" onRetry={() => retry()} />;
  if (loading || !detail) {
    return (
      <div className="space-y-6">
        <SkeletonCard variant="profile" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <SkeletonCard variant="card" rows={5} className="lg:col-span-2" />
          <SkeletonCard variant="card" rows={4} />
        </div>
      </div>
    );
  }

  const { partner, agreement, vehicles, statement } = detail;
  const live = agreement?.status === "active";
  const carsBlocked = carChangeBlock(partner, contracts.current);
  // Once a contract is signed, new cars and new rates wait for an add-on.
  const underContract = live && signedContract(contracts.contracts) !== null;
  const pendingChanges = vehicles.filter((v) => v.waiting_for_contract || v.proposed_daily_rate).length;

  return (
    <div className="space-y-6">
      <PartnerDetailHeader partner={partner} dialogs={dialogs} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <StatementCard statement={statement} dialogs={dialogs} />
          <PartnerCarOffersCard partnerId={partner.id} blockedReason={carsBlocked} dialogs={dialogs} />
          <PartnerVehiclesCard
            vehicles={vehicles}
            live={live}
            underContract={underContract}
            blockedReason={carsBlocked}
            dialogs={dialogs}
          />
          <PartnerTimeOffCard partnerId={partner.id} dialogs={dialogs} />
          <TransactionsCard partnerId={partner.id} dialogs={dialogs} />
        </div>
        <div className="min-w-0 space-y-6">
          <ContractCard
            partnerId={partner.id}
            partnerName={partner.full_name}
            live={live}
            pendingChanges={pendingChanges}
            dialogs={dialogs}
          />
          <AgreementCard partnerId={partner.id} agreement={agreement} dialogs={dialogs} />
          <PartnerProfileCard partner={partner} onEdit={() => dialogs.open({ kind: "edit" })} />
        </div>
      </div>
      <PartnerDialogs detail={detail} dialogs={dialogs} />
    </div>
  );
}
