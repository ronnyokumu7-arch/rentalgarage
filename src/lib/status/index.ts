// src/lib/status/index.ts
// Every status in the app: its words, its colour and its icon, in one place.
// Show one with <StatusBadge {...statusOf(BOOKING_STATUS, booking.status)} />.
//
// Colours mean the same thing everywhere:
//   success  good or ready         (Active, Available, Paid, Signed)
//   brand    happening now         (Active trip, Rented, In progress)
//   warning  needs attention       (Pending, Overdue soon, Maintenance)
//   danger   blocked or failed     (Suspended, Overdue, Cancelled, Void)
//   info     waiting on someone    (Sent, In review)
//   neutral  finished or inactive  (Completed, Retired, Draft, Inactive)
import type { Icon } from "@phosphor-icons/react";
import {
  Archive,
  Car,
  CheckCircle,
  CircleNotch,
  CreditCard,
  HourglassMedium,
  IdentificationCard,
  MinusCircle,
  ShieldCheck,
  Envelope,
  Shield,
  ShieldWarning,
  Star,
  Clock,
  Eye,
  Money,
  PaperPlaneTilt,
  PencilLine,
  PhoneCall,
  Prohibit,
  Signature,
  UserMinus,
  WarningCircle,
  Wrench,
  XCircle,
} from "@phosphor-icons/react/ssr";
import type { Quotation } from "@/lib/api/invoices";
import type {
  BookingStatus,
  ContractStatus,
  DriverStatus,
  InvoiceStatus,
  PaymentStatus,
  TaskStatus,
  User,
  VehicleStatus,
} from "@/lib/types";
import type { PartnerAccountStatus } from "@/lib/agency-partners/types";

export type StatusTone = "success" | "brand" | "warning" | "danger" | "info" | "neutral";

export interface StatusInfo {
  label: string;
  tone: StatusTone;
  icon?: Icon;
  /** Live states get a soft ring on their dot. */
  pulse?: boolean;
  /** Tooltip: what the status means. */
  hint?: string;
}

export type StatusMap<K extends string> = Record<K, StatusInfo>;

/** Avatar tint per tone: the same colours as the status pills, for list avatars. */
export const AVATAR_TONE: Record<StatusTone, string> = {
  success: "border-success-border bg-success-bg text-success-text",
  brand: "border-primary/20 bg-primary-subtle text-primary-text",
  warning: "border-warning-border bg-warning-bg text-warning-text",
  danger: "border-danger-border bg-danger-bg text-danger-text",
  info: "border-info-border bg-info-bg text-info-text",
  neutral: "border-surface-border bg-surface-sunken text-ink-secondary",
};

/** Ring per tone, for avatars that show a picture (e.g. a car brand logo). */
export const AVATAR_RING: Record<StatusTone, string> = {
  success: "ring-success-text/60",
  brand: "ring-primary/60",
  warning: "ring-warning-text/60",
  danger: "ring-danger-text/60",
  info: "ring-info-text/60",
  neutral: "ring-ink-muted/30",
};

/** Look up a status; unknown values show their own words in grey instead of breaking. */
export function statusOf<K extends string>(map: StatusMap<K>, value: K | string | null | undefined): StatusInfo {
  if (value && value in map) return map[value as K];
  const words = (value ?? "Unknown").replace(/_/g, " ");
  return { label: words.charAt(0).toUpperCase() + words.slice(1), tone: "neutral" };
}

export const BOOKING_STATUS: StatusMap<BookingStatus> = {
  pending: { label: "Pending", tone: "warning", icon: Clock, hint: "Waiting to be confirmed" },
  confirmed: { label: "Confirmed", tone: "success", icon: CheckCircle, hint: "Confirmed, trip not started yet" },
  active: { label: "Active", tone: "brand", icon: Car, pulse: true, hint: "The car is out on this trip" },
  completed: { label: "Completed", tone: "neutral", icon: CheckCircle },
  cancelled: { label: "Cancelled", tone: "danger", icon: XCircle },
};

export const VEHICLE_STATUS: StatusMap<VehicleStatus> = {
  pending_activation: {
    label: "Pending",
    tone: "warning",
    icon: Clock,
    hint: "Needs activating before it can be booked",
  },
  available: { label: "Available", tone: "success", icon: CheckCircle },
  rented: { label: "Rented", tone: "brand", icon: Car },
  maintenance: { label: "Maintenance", tone: "warning", icon: Wrench, hint: "In the garage" },
  retired: { label: "Retired", tone: "neutral", icon: Archive },
};

/** A car's status, or "Archived" when it has been archived. */
export function vehicleStatus(status: VehicleStatus | string, isArchived?: boolean): StatusInfo {
  if (isArchived) return { label: "Archived", tone: "neutral", icon: Archive };
  return statusOf(VEHICLE_STATUS, status);
}

export const DRIVER_STATUS: StatusMap<DriverStatus> = {
  available: { label: "Available", tone: "success", icon: CheckCircle },
  on_trip: { label: "On trip", tone: "brand", icon: Car },
  on_leave: { label: "On leave", tone: "neutral", icon: Clock },
  suspended: { label: "Suspended", tone: "danger", icon: Prohibit },
};

export type ClientStatus = "active" | "pending" | "suspended" | "inactive";
export const CLIENT_STATUS: StatusMap<ClientStatus> = {
  active: { label: "Active", tone: "success", icon: CheckCircle },
  pending: { label: "Pending", tone: "warning", icon: Clock, hint: "Not verified yet" },
  suspended: { label: "Suspended", tone: "danger", icon: Prohibit },
  inactive: { label: "Inactive", tone: "neutral", icon: Archive },
};

/** A client's identity check, from verification_status (and a pending account). */
export function verificationStatus(client: {
  verification_status?: string | null;
  status?: string | null;
}): StatusInfo {
  switch (client.verification_status) {
    case "verified":
      return { label: "ID verified", tone: "success", icon: IdentificationCard };
    case "rejected":
      return { label: "Verification rejected", tone: "danger", icon: XCircle };
    case "under_review":
      return { label: "Under review", tone: "warning", icon: Eye, hint: "Documents in, waiting for your review" };
    case "sent":
      return {
        label: "Link sent",
        tone: "info",
        icon: PaperPlaneTilt,
        hint: "Waiting for the client to send documents",
      };
  }
  if (client.status === "pending") return { label: "Review & verify", tone: "brand", icon: ShieldCheck };
  return { label: "Not verified", tone: "neutral", icon: MinusCircle, hint: "Verification not started" };
}

/**
 * A driving licence, from its expiry date. `short` drops the "DL" prefix for
 * places that already say "Driving License" (a table column).
 */
export function licenceStatus(dlExpiry?: string | null, short = false): StatusInfo {
  const dl = short ? "" : "DL ";
  const cap = (t: string) => (short ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  const expiry = dlExpiry ? new Date(dlExpiry) : null;
  if (!expiry || Number.isNaN(expiry.getTime())) {
    return { label: cap(`${dl}not provided`), tone: "neutral", icon: MinusCircle };
  }
  const days = Math.ceil((expiry.getTime() - Date.now()) / 86_400_000);
  if (days < 0) return { label: cap(`${dl}expired`), tone: "danger", icon: XCircle };
  if (days <= 30) {
    const when = days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`;
    return { label: cap(`${dl}expires ${when}`), tone: "warning", icon: Clock };
  }
  return { label: cap(`${dl}valid`), tone: "success", icon: CreditCard };
}

/** A missing value or a step not reached yet (e.g. driving arrangement not chosen). */
export const NOT_PROVIDED: StatusInfo = { label: "Not provided", tone: "neutral", icon: MinusCircle };
export const WAITING: StatusInfo = { label: "Waiting", tone: "neutral", icon: HourglassMedium };

export const TASK_STATUS: StatusMap<TaskStatus> = {
  unassigned: { label: "Unassigned", tone: "warning", icon: UserMinus, hint: "Nobody is on this yet" },
  pending: { label: "To do", tone: "neutral", icon: Clock },
  in_progress: { label: "In progress", tone: "brand", icon: CircleNotch },
  in_review: { label: "In review", tone: "info", icon: Eye },
  blocked: { label: "Blocked", tone: "danger", icon: Prohibit },
  completed: { label: "Completed", tone: "success", icon: CheckCircle },
};

export const INVOICE_STATUS: StatusMap<InvoiceStatus> = {
  draft: { label: "Draft", tone: "neutral", icon: PencilLine },
  sent: { label: "Sent", tone: "info", icon: PaperPlaneTilt, hint: "Waiting for the client to pay" },
  partially_paid: { label: "Partly paid", tone: "warning", icon: Money },
  paid: { label: "Paid", tone: "success", icon: CheckCircle },
  overdue: { label: "Overdue", tone: "danger", icon: WarningCircle },
  void: { label: "Void", tone: "danger", icon: XCircle },
};

export const QUOTATION_STATUS: StatusMap<Quotation["status"]> = {
  draft: { label: "Draft", tone: "neutral", icon: PencilLine },
  sent: { label: "Sent", tone: "info", icon: PaperPlaneTilt, hint: "Waiting for the client to accept" },
  accepted: { label: "Accepted", tone: "success", icon: CheckCircle },
  declined: { label: "Declined", tone: "danger", icon: XCircle },
  expired: { label: "Expired", tone: "neutral", icon: Clock },
  cancelled: { label: "Cancelled", tone: "danger", icon: Prohibit },
};

export const PAYMENT_STATUS: StatusMap<PaymentStatus> = {
  pending: { label: "To confirm", tone: "warning", icon: Clock, hint: "Check the payment arrived, then confirm it" },
  completed: { label: "Completed", tone: "success", icon: CheckCircle },
  failed: { label: "Failed", tone: "danger", icon: XCircle },
  void: { label: "Void", tone: "danger", icon: Prohibit },
};

export const CONTRACT_STATUS: StatusMap<ContractStatus> = {
  draft: { label: "Draft", tone: "neutral", icon: PencilLine },
  sent: { label: "Sent", tone: "info", icon: PaperPlaneTilt, hint: "Waiting for the client to sign" },
  signed: { label: "Signed", tone: "success", icon: Signature },
  void: { label: "Void", tone: "danger", icon: Prohibit },
};
/** A contract the client signed but whose handover signature is still missing. */
export const CONTRACT_AWAITING_HANDOVER: StatusInfo = {
  label: "Awaiting handover",
  tone: "warning",
  icon: Clock,
  hint: "Handover signature pending",
};
/** The client signed the handover checklist but not the contract itself yet. */
export const CONTRACT_PARTIAL: StatusInfo = {
  label: "Partial",
  tone: "warning",
  icon: Clock,
  hint: "The client signed the handover checklist but hasn't signed the contract yet",
};

/** A contract's status, including the two half-signed steps the agency needs to chase. */
export function contractStatus(
  status: ContractStatus | string,
  signedByClient?: boolean,
  handoverSignedAt?: string | null
): StatusInfo {
  if (status === "signed" && !(signedByClient && handoverSignedAt)) return CONTRACT_AWAITING_HANDOVER;
  if (status === "sent" && handoverSignedAt) return CONTRACT_PARTIAL;
  return statusOf(CONTRACT_STATUS, status);
}

export type SubscriptionStatus =
  "active" | "trial" | "pending_verification" | "past_due" | "grace" | "suspended" | "cancelled" | "expired";
export const SUBSCRIPTION_STATUS: StatusMap<SubscriptionStatus> = {
  active: { label: "Active", tone: "success", icon: CheckCircle },
  trial: { label: "Trial", tone: "info", icon: Clock },
  pending_verification: {
    label: "Pending approval",
    tone: "warning",
    icon: Clock,
    hint: "Payment sent, waiting for approval",
  },
  past_due: { label: "Past due", tone: "warning", icon: WarningCircle },
  grace: { label: "Grace period", tone: "warning", icon: Clock },
  suspended: { label: "Suspended", tone: "danger", icon: Prohibit },
  cancelled: { label: "Cancelled", tone: "neutral", icon: XCircle },
  expired: { label: "Expired", tone: "danger", icon: XCircle },
};

/** Where a team member's account stands: owner, blocked, invited, or how far verified. */
export function userStatus(user: User): StatusInfo {
  const email = user.email_verified === true;
  const phone = user.phone_verified === true;
  if (user.is_tenant_owner === true)
    return { label: "Agency owner", tone: "brand", icon: Star, hint: "Primary owner of this agency" };
  if (user.is_suspended === true)
    return { label: "Suspended", tone: "danger", icon: ShieldWarning, hint: "Account suspended by an admin" };
  if (user.is_active === false)
    return { label: "Inactive", tone: "neutral", icon: Prohibit, hint: "Account deactivated" };
  if (user.is_onboarded === false)
    return { label: "Pending", tone: "warning", icon: Clock, hint: "Invited, hasn't finished setting up" };
  if (email !== phone) {
    return {
      label: "Verify",
      tone: "warning",
      icon: Shield,
      hint: email ? "Email verified, phone pending" : "Phone verified, email pending",
    };
  }
  if (!email) return { label: "Unverified", tone: "neutral", icon: Envelope, hint: "Email and phone not verified yet" };
  return { label: "Active", tone: "success", icon: CheckCircle, hint: "Verified and active" };
}

export const PARTNER_ACCOUNT_STATUS: StatusMap<PartnerAccountStatus> = {
  invited: { label: "Invited", tone: "warning", hint: "Hasn't set up their account yet" },
  active: { label: "Active", tone: "success", hint: "Can sign in to the partner portal" },
  suspended: { label: "Suspended", tone: "danger", hint: "Can't sign in until reactivated" },
  inactive: { label: "No access", tone: "neutral", hint: "Needs a new sign-in link" },
};

export type TaskPriority = "urgent" | "high" | "medium" | "low";
export const TASK_PRIORITY: StatusMap<TaskPriority> = {
  urgent: { label: "Urgent", tone: "danger" },
  high: { label: "High", tone: "warning" },
  medium: { label: "Medium", tone: "brand" },
  low: { label: "Low", tone: "neutral" },
};

export type CommissionPaymentStatus = "pending" | "verified" | "rejected";
export const COMMISSION_PAYMENT_STATUS: StatusMap<CommissionPaymentStatus> = {
  pending: { label: "Pending", tone: "warning", icon: Clock, hint: "Waiting for the platform to check the payment" },
  verified: { label: "Verified", tone: "success", icon: CheckCircle },
  rejected: { label: "Rejected", tone: "danger", icon: XCircle },
};

export type AgencyRequestStatus = "new" | "approved" | "rejected";
export const AGENCY_REQUEST_STATUS: StatusMap<AgencyRequestStatus> = {
  new: { label: "New", tone: "brand", hint: "Waiting for your review" },
  approved: { label: "Approved", tone: "success", icon: CheckCircle, hint: "An agency was created from this request" },
  rejected: { label: "Rejected", tone: "neutral", icon: XCircle, hint: "Turned down; the requester wasn't told" },
};

// Requests customers send from the agency's own website (Website → Requests).
export type WebsiteRequestStatus = "new" | "contacted" | "booked" | "closed";
export const WEBSITE_REQUEST_STATUS: StatusMap<WebsiteRequestStatus> = {
  new: { label: "New", tone: "brand", hint: "Waiting for a call back" },
  contacted: { label: "Contacted", tone: "info", icon: PhoneCall, hint: "You've spoken to the customer" },
  booked: { label: "Booked", tone: "success", icon: CheckCircle, hint: "Turned into a booking" },
  closed: { label: "Closed", tone: "neutral", icon: XCircle, hint: "Not going ahead" },
};
