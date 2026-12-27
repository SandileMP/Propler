import type { Viewer } from "./auth";

export type AppRole = "customer" | "operator" | "compliance_officer" | "admin";

/**
 * Grok Bot team admins act as admin for v1 testing.
 * Team members are customers. A later release can map a separate compliance officer.
 */
export function roleFor(viewer: Viewer): AppRole | null {
  if (!viewer.verified || viewer.kind !== "person") return null;
  if (viewer.appVisibility === "private") return "admin";
  if (viewer.appVisibility === "team" && viewer.teamRole === "admin") return "admin";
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
