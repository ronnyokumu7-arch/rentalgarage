import apiClient from "@/lib/api-client";
import { fetchAllPages } from "@/lib/api/fetchAllPages";
import { normalizePersonName } from "@/lib/client-name";
import type { AxiosRequestConfig } from "axios";
import type { Client, ClientCreate, ClientUpdate, Booking, PaginatedResponse, PaidBackLine } from "@/lib/types";

// ─── Portal-safe client shape (GET/PATCH /clients/me) ────────────────────────
// Mirrors the backend PortalClientOut: no risk flags, no review notes, no
// licence details, no document images.
export interface PortalClient {
  id: number;
  tenant_id: number;

  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
  email: string | null;
  phone: string | null;

  id_type: string | null;
  id_number: string | null;

  driving_arrangement: string | null;
  status: string | null;
  verification_status: string | null;

  tax_pin: string | null;
  residential_address: string | null;
  work_address: string | null;
  next_of_kin_name: string | null;
  next_of_kin_phone: string | null;
  avatar_image: string | null;

  is_portal_user: boolean;
  last_login_at: string | null;
  created_at: string | null;
}

// The ONLY fields a client may change themselves (backend rejects the rest).
// Send null/"" to clear a value.
export interface PortalProfileUpdate {
  email?: string | null;
  residential_address?: string | null;
  work_address?: string | null;
  next_of_kin_name?: string | null;
  next_of_kin_phone?: string | null;
  tax_pin?: string | null;
}

// ─── Portal drivers (GET/POST/PATCH/DELETE /clients/me/drivers) ──────────────
export type DriverVerificationStatus = "unverified" | "sent" | "under_review" | "verified" | "rejected";

// Mirrors the backend PortalDriverOut. ID/licence numbers arrive masked.
export interface PortalDriver {
  id: number;
  full_name: string;
  phone: string;
  email: string | null;
  id_number_masked: string | null;
  dl_number_masked: string | null;
  dl_expiry: string | null; // YYYY-MM-DD
  dl_issued_date: string | null; // YYYY-MM-DD
  verification_status: DriverVerificationStatus;
  rejection_notes: string | null; // agency's reason after a rejection
  has_id_photo: boolean;
  has_dl_photo: boolean;
  has_selfie: boolean;
  created_at: string;
}

export interface PortalDriverCreate {
  full_name: string;
  phone: string;
  email?: string | null;
  id_number: string;
  dl_number: string;
  dl_expiry?: string | null; // YYYY-MM-DD, must be in the future
  dl_issued_date?: string | null; // YYYY-MM-DD, must be in the past
}

// All optional; send only what changed.
export type PortalDriverUpdate = Partial<PortalDriverCreate>;

export interface PortalVerificationLink {
  verification_link: string;
  expires_at: string;
}

// ─── Portal-safe booking shape (GET /clients/me/bookings) ────────────────────
// Mirrors the backend PortalBookingOut: no driver ID/licence numbers, no
// tenant_id, no internal pricing fields. Money arrives as strings from the API.
export interface PortalBooking {
  /** Money that went back to the client on this booking (the booking page only). */
  paid_back?: PaidBackLine[];
  id: number;
  booking_number: string | null;
  client_id: number;
  status: string;
  service_type: string;

  vehicle_name: string | null;
  vehicle_plate: string | null;

  destination: string | null;
  pickup_location: string | null;
  return_location: string | null;

  start_date: string;
  end_date: string;
  pickup_at: string | null;
  scheduled_return_at: string | null;
  actual_return_at: string | null;

  currency_code: string;
  daily_rate: number | string | null;
  billable_days: number | null;
  total_amount: number | string;
  /** What the client is charged after any discount (no deposit); null if it couldn't be worked out. */
  amount_charged?: number | string | null;
  discount_amount?: number | string;
  /** What an agreed total added to (or took off) the original price. Missing from an older server. */
  price_change?: number | string;
  /** A chauffeur booking priced per day: the driver's fee per day (daily_rate is the car's). */
  driver_fee_per_day?: number | string | null;
  toll_fees: number | string;
  parking_fees: number | string;
  delivery_fee: number | string;

  cancellation_reason: string | null;
  cancelled_at: string | null;

  driver: { full_name: string; phone: string | null } | null;
  created_at: string;
}

/** The total a client sees: what they're charged after any discount, else the booking's price. */
export const portalTotal = (b: Pick<PortalBooking, "amount_charged" | "total_amount">): number =>
  b.amount_charged != null ? Number(b.amount_charged) : Number(b.total_amount || 0);

const normalizeClientNames = (data: ClientCreate | ClientUpdate) => ({
  ...data,
  ...("first_name" in data && typeof data.first_name === "string"
    ? { first_name: normalizePersonName(data.first_name) }
    : {}),
  ...("last_name" in data && typeof data.last_name === "string"
    ? { last_name: normalizePersonName(data.last_name) }
    : {}),
  ...("full_name" in data && typeof data.full_name === "string"
    ? { full_name: normalizePersonName(data.full_name) }
    : {}),
  ...(typeof data.next_of_kin_name === "string"
    ? { next_of_kin_name: normalizePersonName(data.next_of_kin_name) }
    : {}),
  ...(data.driver ? { driver: { ...data.driver, full_name: normalizePersonName(data.driver.full_name) } } : {}),
});

/** What a client still owes: all open invoices, and the part already past its due date. */
export interface ClientOwing {
  client_id: number;
  owed: number;
  overdue: number;
}

export const clientsApi = {
  // ── Core CRUD ──────────────────────────────────────────────────────────────
  /** Every client of the agency (all pages). Pass `page` for a single page. */
  // Invited clients (link sent, not filled in) come only with include_invited:
  // the Clients page asks for them; bookings, search and the dashboard don't.
  list: (params?: { page?: number; page_size?: number; include_invited?: boolean }) =>
    params?.page
      ? apiClient.get<PaginatedResponse<Client>>("/clients/", { params }).then((r) => r.data.items)
      : fetchAllPages<Client>("/clients/", params?.include_invited ? { include_invited: true } : {}),

  /** Every archived client (all pages). Pass `page` for a single page. */
  listArchived: (params?: { page?: number; page_size?: number }) =>
    params?.page
      ? apiClient.get<PaginatedResponse<Client>>("/clients/archived", { params }).then((r) => r.data.items)
      : fetchAllPages<Client>("/clients/archived"),

  get: (id: number, config?: AxiosRequestConfig) => apiClient.get<Client>(`/clients/${id}`, config).then((r) => r.data),

  /** Every client who still owes money on open invoices, and how much (Owes money filter). */
  owing: () =>
    apiClient.get<ClientOwing[]>("/clients/money/owing", { skipToast: true } as AxiosRequestConfig).then((r) => r.data),

  create: (data: ClientCreate) => apiClient.post<Client>("/clients/", normalizeClientNames(data)).then((r) => r.data),

  update: (id: number, data: ClientUpdate) =>
    apiClient.patch<Client>(`/clients/${id}`, normalizeClientNames(data)).then((r) => r.data),

  delete: (id: number) => apiClient.delete(`/clients/${id}`),

  // ── Status Transitions ─────────────────────────────────────────────────────
  activate: (id: number) => apiClient.post<Client>(`/clients/${id}/activate`).then((r) => r.data),

  suspend: (id: number, reason?: string) => {
    const query = reason ? `?reason=${encodeURIComponent(reason)}` : "";
    return apiClient.post<Client>(`/clients/${id}/suspend${query}`).then((r) => r.data);
  },

  reactivate: (id: number) => apiClient.post<Client>(`/clients/${id}/reactivate`).then((r) => r.data),

  // ── Archive Workflow ───────────────────────────────────────────────────────
  archive: (id: number) => apiClient.post<Client>(`/clients/${id}/archive`).then((r) => r.data),

  restore: (id: number) => apiClient.post<Client>(`/clients/${id}/restore`).then((r) => r.data),

  // ── Vetting & Verification ─────────────────────────────────────────────────
  startVerification: (id: number) =>
    apiClient
      .post<{ verification_link: string; channels_sent: string[]; expires_at: string }>(
        `/clients/${id}/start-verification`
      )
      .then((r) => r.data),

  reviewClient: (id: number, data: { decision: "approve" | "reject"; rejection_notes?: string }) =>
    apiClient.post<{ type: string; message: string }>(`/clients/${id}/review`, data).then((r) => r.data),

  // ── Document Uploads ───────────────────────────────────────────────────────
  uploadAvatar: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient
      .post<Client>(`/clients/${id}/upload-avatar`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  uploadIdFront: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient
      .post<Client>(`/clients/${id}/upload-id-front`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  uploadDlFront: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient
      .post<Client>(`/clients/${id}/upload-dl-front`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  uploadDriverIdFront: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient
      .post<Client>(`/clients/${id}/upload-driver-id-front`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  uploadDriverDlFront: (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient
      .post<Client>(`/clients/${id}/upload-driver-dl-front`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  // ── Related Data (STAFF dashboard only) ────────────────────────────────────
  getBookings: (clientId: number) =>
    apiClient
      .get<PaginatedResponse<Booking>>("/bookings/", { params: { client_id: clientId } })
      .then((r) => r.data.items),

  // ── ✅ CLIENT PORTAL: self-service (client token only) ─────────────────────
  // The server derives the client + tenant from the token. Never pass an ID.

  /** The logged-in client's own profile (portal-safe fields only). */
  getMyProfile: () => apiClient.get<PortalClient>("/clients/me").then((r) => r.data),

  /** A short-lived link to the client's own photo (the staff file links refuse a client pass).
   *  Null when there's none; never toasts. */
  getMyPhotoLink: () =>
    apiClient
      .get<{ url: string }>("/clients/me/photo/signed", { skipToast: true })
      .then((r) => r.data.url)
      .catch(() => null),

  /** Update the fields a client may change themselves. Returns the new profile. */
  updateMyProfile: (data: PortalProfileUpdate) =>
    apiClient.patch<PortalClient>("/clients/me", data).then((r) => r.data),

  /** The logged-in client's own bookings. */
  getMyBookings: (params?: { page?: number; page_size?: number }) =>
    apiClient.get<PaginatedResponse<PortalBooking>>("/clients/me/bookings", { params }).then((r) => r.data.items),

  /** One of the logged-in client's bookings (404 if it isn't theirs). */
  getMyBooking: (bookingId: number) =>
    apiClient.get<PortalBooking>(`/clients/me/bookings/${bookingId}`).then((r) => r.data),

  // ── ✅ CLIENT PORTAL: my drivers ───────────────────────────────────────────

  /** The logged-in client's own drivers (never the agency's pool). */
  getMyDrivers: () => apiClient.get<PortalDriver[]>("/clients/me/drivers").then((r) => r.data),

  /** Add a personal driver. Starts unverified. */
  createMyDriver: (data: PortalDriverCreate) =>
    apiClient.post<PortalDriver>("/clients/me/drivers", data).then((r) => r.data),

  /** Edit one of my drivers. Send only the fields that changed. */
  updateMyDriver: (driverId: number, data: PortalDriverUpdate) =>
    apiClient.patch<PortalDriver>(`/clients/me/drivers/${driverId}`, data).then((r) => r.data),

  /** Remove one of my drivers (archived by the server). */
  removeMyDriver: (driverId: number) => apiClient.delete(`/clients/me/drivers/${driverId}`),

  /** Create the 72-hour link the driver opens to take their ID selfie and submit. */
  requestMyDriverVerification: (driverId: number) =>
    apiClient.post<PortalVerificationLink>(`/clients/me/drivers/${driverId}/request-verification`).then((r) => r.data),

  // ── ✅ Portal Auth & Driver Linking ────────────────────────────────────────

  // Clients sign in with email + password + an emailed code only (lib/api/clientPortalLogin.ts).

  /**
   * Invite link: choose the portal password. No pass is issued; the client then
   * signs in with the returned email, the new password and an emailed code.
   */
  setupPortal: (data: { token: string; client_id: number; tenant_id: number; password: string }) =>
    apiClient
      .post<{ email: string; tenant_id: number }>("/clients/setup-portal", data, { skipToast: true })
      .then((r) => r.data),

  /**
   * Staff endpoint: email the client a setup link (48 hours). Needs their email on file;
   * the link is returned too so it can be copied.
   */
  inviteToPortal: (data: { client_id: number; channel?: "sms" | "email" }) =>
    apiClient
      .post<{
        type: string;
        title: string;
        message: string;
        setup_url: string;
        channel: string;
      }>("/clients/invite-portal", data)
      .then((r) => r.data),

  /**
   * STAFF ONLY: link an existing agency driver to a client
   * (sets employment_type='client'). Not used by the client portal.
   */
  linkDriver: (clientId: number, driverId: number) =>
    apiClient.post<Client>(`/clients/${clientId}/link-driver`, { driver_id: driverId }).then((r) => r.data),

  /**
   * STAFF ONLY: unlink a driver from a client (reverts driver to 'contracted').
   * Not used by the client portal.
   */
  unlinkDriver: (clientId: number, driverId: number) =>
    apiClient.post<Client>(`/clients/${clientId}/unlink-driver`, { driver_id: driverId }).then((r) => r.data),
};
