// src/app/super-admin/agencies/[id]/page.tsx
"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useTenantProfile, type TenantProfileTab } from "@/hooks/useTenantProfile";
import { usePaymentGateways } from "@/hooks/usePaymentGateways"; // ✅ NEW: Import the hook
import { Buildings, CreditCard, Pulse } from "@phosphor-icons/react";
import AgencyProfileHero from "@/components/tenants/AgencyProfileHero";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import SkeletonCard from "@/components/ui/SkeletonCard";
import Button from "@/components/ui/Button";
import { useSetPageHeader } from "@/context/page-header-context";
import { BusinessIdentitySection } from "@/components/tenants/BusinessIdentitySection";
import { AdminSnapshotSection } from "@/components/tenants/AdminSnapshotSection";
import { SubscriptionStatusCard } from "@/components/tenants/SubscriptionStatusCard";
import { PaymentGatewaysSection } from "@/components/tenants/PaymentGatewaysSection";
import { ChangeAdminEmailModal } from "@/components/tenants/ChangeAdminEmailModal";
import { HealthScoreCard } from "@/components/tenants/health/HealthScoreCard";
import { ActivityPulseWidget } from "@/components/tenants/health/ActivityPulseWidget";
import { FleetUtilizationGauge } from "@/components/tenants/health/FleetUtilizationGauge";
import { RevenueVelocitySparkline } from "@/components/tenants/health/RevenueVelocitySparkline";
import { PaymentReliabilityStreak } from "@/components/tenants/health/PaymentReliabilityStreak";
import { SupportTicketTrend } from "@/components/tenants/health/SupportTicketTrend";
import { useAgencyHealth } from "@/hooks/useAgencyHealth";
import type { PaymentGatewayPayload, GatewayType } from "@/lib/types"; // ✅ NEW: Import types

const TABS = [
  { id: "profile", label: "Profile", icon: Buildings },
  { id: "subscription", label: "Subscription", icon: CreditCard },
  { id: "health", label: "Health", icon: Pulse },
];

/** Same layout as the other profile pages: a narrow column and a wide one (stacked below xl). */
function Columns({
  narrow,
  wide,
  stretch = false,
}: {
  narrow: React.ReactNode;
  wide: React.ReactNode;
  stretch?: boolean;
}) {
  return (
    <div className={`grid grid-cols-1 gap-6 xl:grid-cols-3 ${stretch ? "items-stretch" : "items-start"}`}>
      <div className="min-w-0 space-y-6">{narrow}</div>
      <div className="min-w-0 space-y-6 xl:col-span-2">{wide}</div>
    </div>
  );
}

const healthSkeleton = (height: string) => (
  <div className={`animate-pulse rounded-ui border border-surface-border bg-surface ${height}`} />
);

export default function AgencyProfilePage() {
  const params = useParams();
  const agencyId = params.id as string;

  const { tenant, isLoading, error, activeTab, setActiveTab, refetch } = useTenantProfile(agencyId);
  const { data: healthData, isLoading: isHealthLoading } = useAgencyHealth(agencyId);

  // ✅ NEW: Initialize the payment gateways hook for this specific agency
  const {
    gateways,
    isLoading: isGatewaysLoading,
    isCreating,
    isUpdating,
    isDeleting,
    isTesting,
    createGateway,
    updateGateway,
    deleteGateway,
    testGateway,
  } = usePaymentGateways(agencyId);

  // ✅ NEW: Resolve Create vs Update for the Super Admin context
  const handleSave = async (payload: PaymentGatewayPayload, gatewayType: GatewayType | string, configId?: number) => {
    if (configId) {
      await updateGateway({ gatewayType, configId, payload });
    } else {
      await createGateway({ gatewayType, payload });
    }
  };

  const [isChangeEmailModalOpen, setIsChangeEmailModalOpen] = useState(false);
  useSetPageHeader(tenant?.name ?? "Agency", "Agency profile");

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonCard variant="profile" />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <SkeletonCard variant="card" rows={4} />
          <SkeletonCard variant="card" rows={5} className="xl:col-span-2" />
        </div>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-ui border border-surface-border bg-surface px-6 py-16 text-center shadow-card">
        <p className="font-semibold text-ink-primary">This agency could not be loaded.</p>
        {error && <p className="text-sm text-ink-muted">{error}</p>}
        <Button variant="secondary" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <AgencyProfileHero
        tenant={tenant}
        health={healthData?.score ?? null}
        healthLoading={isHealthLoading}
        onChangeEmail={() => setIsChangeEmailModalOpen(true)}
      />

      <PremiumTabSwitcher
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={(id) => setActiveTab(id as TenantProfileTab)}
      />

      {activeTab === "profile" && (
        <Columns
          stretch
          narrow={<AdminSnapshotSection tenant={tenant} onChangeEmailClick={() => setIsChangeEmailModalOpen(true)} />}
          wide={<BusinessIdentitySection tenant={tenant} onUpdated={refetch} />}
        />
      )}

      {activeTab === "subscription" && (
        <Columns
          narrow={
            <div className="xl:sticky xl:top-24">
              <SubscriptionStatusCard tenant={tenant} onUpdated={refetch} />
            </div>
          }
          wide={
            <PaymentGatewaysSection
              gateways={gateways}
              isLoading={isGatewaysLoading}
              isSaving={isCreating || isUpdating}
              isTesting={isTesting}
              isDeleting={isDeleting}
              onSave={handleSave}
              onTest={async (payload, gatewayType) => {
                await testGateway({ gatewayType, payload });
              }}
              onDelete={(gatewayType, configId) => deleteGateway({ gatewayType, configId })}
              onUpdated={refetch}
            />
          }
        />
      )}

      {activeTab === "health" && (
        <Columns
          narrow={
            isHealthLoading ? (
              <>
                {healthSkeleton("h-[400px]")}
                {healthSkeleton("h-[280px]")}
              </>
            ) : healthData ? (
              <>
                <HealthScoreCard score={healthData.score} />
                <SupportTicketTrend data={healthData.supportTickets} />
              </>
            ) : null
          }
          wide={
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {isHealthLoading ? (
                Array.from({ length: 4 }).map((_, i) => <div key={i}>{healthSkeleton("h-[280px]")}</div>)
              ) : healthData ? (
                <>
                  <ActivityPulseWidget data={healthData.activity} />
                  <FleetUtilizationGauge data={healthData.utilization} />
                  <RevenueVelocitySparkline data={healthData.revenueVelocity} />
                  <PaymentReliabilityStreak data={healthData.paymentReliability} />
                </>
              ) : null}
            </div>
          }
        />
      )}

      {isChangeEmailModalOpen && (
        <ChangeAdminEmailModal
          tenantId={tenant.id}
          currentAdminEmail={tenant.admin_email || tenant.email}
          currentAdminPhone={tenant.admin_phone || tenant.phone_number}
          onClose={() => setIsChangeEmailModalOpen(false)}
          onSuccess={refetch}
        />
      )}
    </div>
  );
}
