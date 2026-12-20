// src/lib/partner/types.ts
// Shapes returned by /api/v1/partner/*. Partners only ever receive data about
// themselves: never client details and never the agency's client price.

export interface Partner {
  id: number;
  tenant_id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  avatar_url: string | null;
  email_verified: boolean;
  last_login_at: string | null;
}

export interface PartnerTokens {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  partner: Partner;
}

export interface PartnerLoginInput {
  email: string;
  password: string;
}

export interface PartnerSetupInput {
  email: string;
  token: string;
  password: string;
}

export interface PartnerResetPasswordInput {
  email: string;
  token: string;
  new_password: string;
}

export interface PartnerChangePasswordInput {
  current_password: string;
  new_password: string;
}
