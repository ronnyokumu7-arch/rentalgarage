// src/components/companies/CorporateClients.tsx
// The Corporate tab of the Clients page.
"use client";

import CompaniesPhoneList from "@/components/companies/CompaniesPhoneList";
import CompaniesTable from "@/components/companies/CompaniesTable";
import { useCompaniesList } from "@/hooks/companies/useCompaniesList";
import { useIsPhone } from "@/hooks/useIsPhone";

interface Props {
  onAddClient: () => void;
  onAddCompany: () => void;
  onShowIndividuals: () => void;
}

export default function CorporateClients({ onAddClient, onAddCompany, onShowIndividuals }: Props) {
  const list = useCompaniesList();
  // Build only the layout this screen shows (null = not known yet: both).
  const isPhone = useIsPhone();
  return (
    <>
      {isPhone !== false && (
        <CompaniesPhoneList list={list} onAddCompany={onAddCompany} onShowIndividuals={onShowIndividuals} />
      )}
      {isPhone !== true && <CompaniesTable list={list} onAddClient={onAddClient} onAddCompany={onAddCompany} />}
    </>
  );
}
