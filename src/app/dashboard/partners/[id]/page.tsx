// src/app/dashboard/partners/[id]/page.tsx
// One partner: account, contract, agreement, offered cars, cars, time off, this cycle's statement and transactions.
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ListChecks } from "@phosphor-icons/react";
import SkeletonCard from "@/components/ui/SkeletonCard";
import AgreementCard from "@/components/agency-partners/detail/AgreementCard";
import ContractCard from "@/components/agency-partners/detail/ContractCard";
import PartnerKeyNumbers from "@/components/agency-partners/detail/PartnerKeyNumbers";
import PartnerProfileHero from "@/components/agency-partners/detail/PartnerProfileHero";
import PartnerCarOffersCard from "@/components/agency-partners/detail/PartnerCarOffersCard";
import PartnerProfileCard from "@/components/agency-partners/detail/PartnerProfileCard";
import PartnerTimeOffCard from "@/components/agency-partners/detail/PartnerTimeOffCard";
import PartnerVehiclesCard from "@/components/agency-partners/detail/PartnerVehiclesCard";
import StatementCard from "@/components/agency-partners/detail/StatementCard";
import TransactionsCard from "@/components/agency-partners/transactions/TransactionsCard";
import PartnerDialogs from "@/components/agency-partners/dialogs/PartnerDialogs";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import ChecklistCard from "@/components/my-profile/ChecklistCard";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAgencyPartner } from "@/hooks/agency-partners/useAgencyPartner";
import { usePartnerContracts } from "@/hooks/agency-partners/usePartnerContracts";
import { usePartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { carChangeBlock } from "@/lib/agency-partners/car-changes";
import { PARTNERS_PATH } from "@/lib/agency-partners/format";
import { partnerReadiness } from "@/lib/agency-partners/readiness";
import { signedContract } from "@/lib/partner-contract/format";
import { shortName } from "@/lib/person-name";

export default function PartnerDetailPage() {
  const params = useParams<{ id: string }>();
  const partnerId = Number(params.id);
  const { detail, loading, notFound, failed, retry, isAdmin, ready } = useAgencyPartner(partnerId);
  const dialogs = usePartnerDialogs();
  const contracts = usePartnerContracts(partnerId);

  useSetPageHeader(shortName(detail?.partner.full_name) || "Partner", "Agreement, cars and payouts");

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
  const readiness = partnerReadiness(detail, contracts.contracts);

  return (
    <div className="space-y-6 pb-10">
      <Link
        href={PARTNERS_PATH}
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-primary"
      >
        <ArrowLeft size={16} weight="bold" aria-hidden="true" />
        Partners
      </Link>
      <PartnerProfileHero detail={detail} contracts={contracts.contracts} readiness={readiness} dialogs={dialogs} />
      <PartnerKeyNumbers detail={detail} />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <StatementCard statement={statement} dialogs={dialogs} />
          <PartnerCarOffersCard partnerId={partner.id} blockedReason={carsBlocked} dialogs={dialogs} />
          <div id="partner-cars" className="scroll-mt-24">
            <PartnerVehiclesCard
              vehicles={vehicles}
              live={live}
              underContract={underContract}
              blockedReason={carsBlocked}
              dialogs={dialogs}
            />
          </div>
          <PartnerTimeOffCard partnerId={partner.id} dialogs={dialogs} />
          <TransactionsCard partnerId={partner.id} dialogs={dialogs} />
        </div>
        <div className="min-w-0 space-y-6">
          <ChecklistCard
            id="ready"
            icon={ListChecks}
            title="Partnership"
            description="What needs to be in place for their cars to earn and get paid."
            items={readiness.items}
          />
          <div id="partner-contract" className="scroll-mt-24">
            <ContractCard
              partnerId={partner.id}
              partnerName={partner.full_name}
              live={live}
              pendingChanges={pendingChanges}
              dialogs={dialogs}
            />
          </div>
          <div id="partner-agreement" className="scroll-mt-24">
            <AgreementCard partnerId={partner.id} agreement={agreement} dialogs={dialogs} />
          </div>
          <div id="partner-details" className="scroll-mt-24">
            <PartnerProfileCard partner={partner} onEdit={() => dialogs.open({ kind: "edit" })} />
          </div>
        </div>
      </div>
      <PartnerDialogs detail={detail} dialogs={dialogs} />
    </div>
  );
}
