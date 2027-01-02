// src/lib/api/companies.ts
// Corporate clients: the companies an agency rents to, their documents and staff drivers.
import apiClient from "@/lib/api-client";
import type { ClientInvite, ClientInviteBody } from "@/lib/api/clientInvites";

export type CompanyStatus = "pending" | "approved" | "rejected" | "suspended";
export type ContactRole = "admin" | "finance" | "signatory";

export interface CompanyContact {
  full_name: string;
  job_title: string | null;
  phone: string | null;
  email: string | null;
}

export interface CompanyListItem {
  id: number;
  name: string;
  trading_name: string | null;
  company_type: string | null;
  type_label: string | null;
  tax_id: string | null;
  registration_number: string | null;
  phone: string | null;
  email: string | null;
  status: CompanyStatus;
  status_reason: string | null;
  is_archived: boolean;
  admin: CompanyContact | null;
  staff_count: number;
  missing_count: number;
  created_at: string;
}

export interface CompanyDocument {
  kind: string;
  label: string;
  required: boolean;
  url: string | null;
  file_name: string | null;
  content_type: string | null;
  uploaded_at: string | null;
}

export interface CompanyMissing {
  key: string;
  section: "details" | "contacts" | "documents" | "email";
  label: string;
}

export interface Company extends CompanyListItem {
  country: string;
  address: string | null;
  website: string | null;
  notes: string | null;
  finance: CompanyContact | null;
  signatory: CompanyContact | null;
  documents: CompanyDocument[];
  missing: CompanyMissing[];
  free_emails: string[];
  free_email_allowed: boolean;
  free_email_reason: string | null;
  approved_at: string | null;
}

/** Only the fields sent are changed; a contact sent as null is removed. */
export type CompanyPayload = Partial<
  Pick<
    Company,
    | "name"
    | "trading_name"
    | "company_type"
    | "registration_number"
    | "tax_id"
    | "address"
    | "phone"
    | "email"
    | "website"
    | "notes"
  > &
    Record<ContactRole, CompanyContact | null>
>;

export interface CompanyTypeOption {
  value: string;
  label: string;
  needs_registration_number: boolean;
  documents: { kind: string; label: string }[];
}

export interface CompanyOptions {
  country: string;
  tax_id_label: string;
  tax_id_hint: string;
  registration_label: string;
  types: CompanyTypeOption[];
}

export interface CompanyMember {
  id: number;
  client_id: number;
  full_name: string;
  phone: string | null;
  work_email: string | null;
  joined_at: string;
  left_at: string | null;
  client_status: string;
  verification_status: string;
  is_invited: boolean;
  invite_expires_at: string | null;
  dl_expiry: string | null;
  client_archived: boolean;
}

/** The company a client drives for now. */
export interface ClientCompany {
  company_id: number;
  name: string;
  status: CompanyStatus;
  work_email: string | null;
}

// Forms show the server's message themselves (useFormSubmission).
const IN_FORM = { skipErrorToast: true } as const;
const SILENT = { skipToast: true } as const;

const post = (path: string, body?: unknown) =>
  apiClient.post<Company>(`/companies/${path}`, body, IN_FORM).then((r) => r.data);

export const companiesApi = {
  options: () => apiClient.get<CompanyOptions>("/companies/options", SILENT).then((r) => r.data),
  list: (archived: boolean) =>
    apiClient.get<CompanyListItem[]>("/companies/", { ...SILENT, params: { archived } }).then((r) => r.data),
  get: (id: number) => apiClient.get<Company>(`/companies/${id}`, SILENT).then((r) => r.data),
  ofClient: (clientId: number) =>
    apiClient.get<ClientCompany | null>(`/companies/by-client/${clientId}`, SILENT).then((r) => r.data),

  create: (body: CompanyPayload) => post("", body),
  update: (id: number, body: CompanyPayload) =>
    apiClient.patch<Company>(`/companies/${id}`, body, IN_FORM).then((r) => r.data),

  uploadDocument: (id: number, kind: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiClient
      .post<Company>(`/companies/${id}/documents/${kind}`, form, { ...IN_FORM, timeout: 60_000 })
      .then((r) => r.data);
  },
  removeDocument: (id: number, kind: string) =>
    apiClient.delete<Company>(`/companies/${id}/documents/${kind}`, IN_FORM).then((r) => r.data),

  // Agency admins only.
  approve: (id: number) => post(`${id}/approve`),
  reject: (id: number, reason: string) => post(`${id}/reject`, { reason }),
  suspend: (id: number, reason: string) => post(`${id}/suspend`, { reason }),
  reactivate: (id: number) => post(`${id}/reactivate`),
  allowFreeEmail: (id: number, reason: string) => post(`${id}/allow-free-email`, { reason }),
  archive: (id: number) => post(`${id}/archive`),
  restore: (id: number) => post(`${id}/restore`),

  members: (id: number) => apiClient.get<CompanyMember[]>(`/companies/${id}/members`, SILENT).then((r) => r.data),
  linkMember: (id: number, clientId: number, workEmail: string | null) =>
    apiClient.post(`/companies/${id}/members`, { client_id: clientId, work_email: workEmail }, IN_FORM),
  inviteMember: (id: number, body: ClientInviteBody & { work_email: string | null }) =>
    apiClient.post<ClientInvite>(`/companies/${id}/members/invite`, body, IN_FORM).then((r) => r.data),
  setMemberEmail: (id: number, memberId: number, workEmail: string | null) =>
    apiClient.patch(`/companies/${id}/members/${memberId}`, { work_email: workEmail }, IN_FORM),
  removeMember: (id: number, memberId: number) => apiClient.delete(`/companies/${id}/members/${memberId}`, IN_FORM),
};
