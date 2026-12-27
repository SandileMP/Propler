export const registrationStatuses = [
  "draft",
  "awaiting_consents",
  "awaiting_payment",
  "kyc_review",
  "ready_for_filing",
  "name_submitted",
  "name_approved",
  "registration_submitted",
  "registered",
  "completed",
  "action_required",
  "name_rejected",
  "rejected_by_authority",
  "cancelled",
  "refund_pending",
  "refunded",
] as const;

export type RegistrationStatus = (typeof registrationStatuses)[number];

const registrationNext: Record<string, RegistrationStatus[]> = {
  draft: ["awaiting_consents", "cancelled"],
  awaiting_consents: ["awaiting_payment", "action_required", "cancelled"],
  awaiting_payment: ["kyc_review", "cancelled"],
  kyc_review: ["ready_for_filing", "action_required", "rejected_by_authority"],
  ready_for_filing: ["name_submitted", "registration_submitted", "action_required"],
  name_submitted: ["name_approved", "name_rejected", "action_required"],
  name_approved: ["registration_submitted", "action_required"],
  name_rejected: ["action_required", "ready_for_filing", "cancelled"],
  registration_submitted: ["registered", "rejected_by_authority", "action_required"],
  registered: ["completed", "action_required"],
  action_required: ["awaiting_consents", "kyc_review", "ready_for_filing", "name_submitted", "registration_submitted", "cancelled"],
  rejected_by_authority: ["refund_pending", "cancelled"],
  refund_pending: ["refunded"],
  completed: [],
  cancelled: [],
  refunded: [],
};

export function nextRegistrationStatuses(from: string, withName: boolean, resumeStatus?: string | null): RegistrationStatus[] {
  const allowed = [...(registrationNext[from] ?? [])];
  if (from === "action_required" && resumeStatus && registrationStatuses.includes(resumeStatus as RegistrationStatus)) {
    if (!allowed.includes(resumeStatus as RegistrationStatus)) allowed.push(resumeStatus as RegistrationStatus);
  }
  return allowed.filter((status) => {
    if (!withName && (status === "name_submitted" || status === "name_approved" || status === "name_rejected")) return false;
    if (withName && from === "ready_for_filing" && status === "registration_submitted") return false;
    if (!withName && from === "ready_for_filing" && status === "name_submitted") return false;
    return true;
  });
}

export function canTransitionRegistration(from: string, to: string, withName: boolean, resumeStatus?: string | null): boolean {
  return nextRegistrationStatuses(from, withName, resumeStatus).includes(to as RegistrationStatus);
}

export const registrationExceptions = [
  "action_required",
  "name_rejected",
  "rejected_by_authority",
  "cancelled",
  "refund_pending",
  "refunded",
] as const;

export const filingStatuses = [
  "scheduled",
  "awaiting_customer_data",
  "awaiting_customer_approval",
  "ready",
  "in_progress",
  "submitted",
  "accepted",
  "rejected",
  "blocked",
  "cancelled",
] as const;

export const kycStatuses = ["not_started", "submitted", "verified", "resubmission_required", "failed"] as const;
export const paymentStatuses = ["pending", "paid", "failed", "partially_refunded", "refunded"] as const;
export const subscriptionStatuses = ["pending_payment", "active", "past_due", "cancel_at_period_end", "cancelled", "expired"] as const;
export const domainStatuses = [
  "requested",
  "paid",
  "registering_domain",
  "configuring_dns",
  "creating_mailboxes",
  "active",
  "failed",
  "renewal_due",
  "transfer_requested",
  "transferred",
  "expired",
] as const;

export const filingMethods = ["staff_manual", "official_delegated", "customer_self"] as const;

const filingNext: Record<string, string[]> = {
  scheduled: ["awaiting_customer_data", "blocked", "cancelled"],
  awaiting_customer_data: ["awaiting_customer_approval", "blocked", "cancelled"],
  awaiting_customer_approval: ["ready", "awaiting_customer_data", "blocked", "cancelled"],
  ready: ["in_progress", "blocked", "cancelled"],
  in_progress: ["submitted", "blocked", "rejected", "cancelled"],
  submitted: ["accepted", "rejected", "blocked"],
  rejected: ["ready", "blocked", "cancelled"],
  blocked: ["ready", "awaiting_customer_data", "cancelled"],
  accepted: [],
  cancelled: [],
};

export function canTransitionFiling(from: string, to: string): boolean {
  return (filingNext[from] ?? []).includes(to);
}
