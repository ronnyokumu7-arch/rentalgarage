import apiClient from "@/lib/api-client";
import type { InvestorEarning, InvestorLedgerResponse } from "@/lib/types";

export interface InvestorLedgerTransactionPayload {
  amount: number;
  description: string;
  vehicle_id?: number | null;
}

export const investorLedgerApi = {
  get: (params?: { investor_id?: number; page?: number; page_size?: number }) =>
    apiClient.get<InvestorLedgerResponse>("/investor-ledger/", { params }).then((r) => r.data),

  recordDeduction: (investorId: number, payload: InvestorLedgerTransactionPayload) =>
    apiClient
      .post<InvestorEarning>(`/investor-ledger/${investorId}/deductions`, payload)
      .then((r) => r.data),

  recordPayout: (investorId: number, payload: InvestorLedgerTransactionPayload) =>
    apiClient
      .post<InvestorEarning>(`/investor-ledger/${investorId}/payouts`, payload)
      .then((r) => r.data),
};
