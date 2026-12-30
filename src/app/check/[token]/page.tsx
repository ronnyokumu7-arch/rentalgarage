"use client";
// /check/<token>: the QR on signed Premium contracts. Shows every version of the
// agreement and whether it is valid, and checks a printed copy's seal code. Anyone
// with the link sees no personal data beyond the renter's initial and surname; the
// original PDF needs the seal code printed on the paper.

import { useParams } from "next/navigation";
import { SealCheck } from "@phosphor-icons/react";
import ContractLoadingState from "@/components/ui/ContractLoadingState";
import ContractErrorState from "@/components/ui/ContractErrorState";
import CheckVersions from "@/components/contract-check/CheckVersions";
import CheckSealForm from "@/components/contract-check/CheckSealForm";
import { useContractCheck } from "@/hooks/public-docs/useContractCheck";
import { checkDay } from "@/lib/contract-check";

function Fact({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-2xs font-bold uppercase tracking-[0.14em] text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-ink-primary">{value || "—"}</dd>
    </div>
  );
}

export default function ContractCheckPage() {
  const token = useParams().token as string;
  const page = useContractCheck(token);

  if (page.loading) return <ContractLoadingState message="Finding the agreement..." />;
  if (page.error || !page.check) return <ContractErrorState message={page.error || "Agreement not found"} />;

  const c = page.check;
  const car = [c.vehicle, c.plate].filter(Boolean).join(" · ");

  return (
    <main className="force-light min-h-screen bg-surface-sunken px-3 py-6 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-2xl space-y-6 rounded-ui border border-surface-border bg-surface p-5 shadow-sm sm:p-8">
        <header className="space-y-1">
          <p className="flex items-center gap-2 text-2xs font-bold uppercase tracking-[0.22em] text-primary">
            <SealCheck size={16} weight="bold" aria-hidden="true" /> Agreement check
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-primary sm:text-3xl">
            {c.agency || "Rental agreement"}
          </h1>
          <p className="font-mono text-sm font-semibold text-ink-muted">Rental agreement No. {c.contract_number}</p>
        </header>

        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Fact label="Renter" value={c.renter} />
          <Fact label="Car" value={car} />
          <Fact label="Pick-up" value={checkDay(c.pickup_at)} />
          <Fact label="Return" value={checkDay(c.return_at)} />
        </dl>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink-primary">Versions</h2>
          <CheckVersions versions={c.versions} />
        </section>

        <CheckSealForm
          result={page.result}
          checking={page.checking}
          downloading={page.downloading}
          error={page.downloadError}
          onVerify={(code) => void page.verify(code)}
          onDownload={(code) => void page.downloadOriginal(code)}
        />

        <p className="border-t border-surface-border pt-4 text-xs text-ink-muted">
          Records kept by Rental Garage for {c.agency || "the agency"}. A printed copy is genuine only if its seal code
          matches here; when a copy and the original differ, the original counts.
        </p>
      </div>
    </main>
  );
}
