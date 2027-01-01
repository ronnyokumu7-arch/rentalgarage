// src/lib/api/clientInvites.ts
import apiClient from "@/lib/api-client";

export interface ClientInvite {
  id: number;
  tenant_id: number;
  token: string;
  status: "pending" | "accepted" | "revoked";
  expires_at: string;
  expected_name: string | null; // the Invited client's name when the link was made
  expected_phone: string | null;
  accepted_client_id: number | null;
  client_id: number | null; // the Invited client row this link fills in
  created_at: string;
  is_expired: boolean;
  is_live: boolean;
}

/** Who is invited: all three are required; the person can correct them. */
export interface ClientInviteBody {
  first_name: string;
  last_name: string;
  phone: string;
  ttl_days?: number;
}

export const clientInvitesApi = {
  /** Invite a client: makes an Invited client row and its single-use link. */
  create: (body: ClientInviteBody) => apiClient.post<ClientInvite>("/clients/invites", body),

  /** The current link of an Invited client (it may have expired). */
  forClient: (clientId: number) => apiClient.get<ClientInvite>(`/clients/${clientId}/invite`),

  /** A new link for an Invited client, with the name and phone as typed now. */
  renew: (clientId: number, body: ClientInviteBody) =>
    apiClient.post<ClientInvite>(`/clients/${clientId}/invite`, body),
};
