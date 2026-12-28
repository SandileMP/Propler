import { adminEmails, operatorEmails } from "@/config/staff";
import type { Viewer } from "./auth";

export type AppRole = "customer" | "operator" | "compliance_officer" | "admin";

/**
 * Back-office admin comes from ADMIN_EMAILS.
 * A local simulated viewer may open the queue only outside production.
 * Named operator emails can work the queue without refund approval.
 */
export function roleFor(viewer: Viewer): AppRole | null {
  if (!viewer.verified || viewer.kind !== "person") return null;
  const email = viewer.email.trim().toLowerCase();
  if (adminEmails().includes(email)) return "admin";
  if (operatorEmails().includes(email)) return "operator";
  if (process.env.NODE_ENV !== "production" && viewer.simulated) {
    if (viewer.appVisibility === "private") return "admin";
    if (viewer.appVisibility === "team" && viewer.teamRole === "admin") return "admin";
  }
  return "customer";
}

export function canOperate(role: AppRole | null): boolean {
  return role === "operator" || role === "admin" || role === "compliance_officer";
}

export function canSeeFullId(role: AppRole | null): boolean {
  return role === "compliance_officer" || role === "admin";
}

export function canApproveRefund(role: AppRole | null): boolean {
  return role === "admin";
}

export function canDeletePersonalData(role: AppRole | null): boolean {
  return role === "admin";
}
