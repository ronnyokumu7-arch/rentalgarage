// src/hooks/useClientProfile.ts
// The client profile page loads through hooks/clients/useClientProfile.

export interface ClientStats {
  totalBookings: number;
  totalRevenue: number;
  activeContracts: number;
  outstandingBalance: number;
  currencyCode: string;
}
