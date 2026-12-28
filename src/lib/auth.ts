import { headers } from "next/headers";
import { getIdentity, requireTeamRole } from "../../cursor/identity.js";
import { sessionEmail } from "./session";

export type Viewer =
  | {
      verified: true;
      simulated: boolean;
      sub: string;
      email: string;
      name: string;
      kind: "person" | "key";
      stage: "production" | "preview";
      appVisibility: "private" | "team" | "public";
      teamRole?: "admin" | "member" | "service";
    }
  | { verified: false; reason: string };

function sessionViewer(email: string): Extract<Viewer, { verified: true }> {
  return {
    verified: true,
    simulated: false,
    sub: `email:${email}`,
    email,
    name: email,
    kind: "person",
    stage: "production",
    appVisibility: "public",
  };
}

export async function getViewer(): Promise<Viewer> {
  const email = await sessionEmail().catch(() => null);
  if (email) return sessionViewer(email);
  const identity = await getIdentity(await headers());
  if (!identity.verified) {
    return { verified: false, reason: identity.reason };
  }
  return {
    verified: true,
    simulated: Boolean(identity.simulated),
    sub: identity.sub,
    email: identity.email,
    name: identity.name,
    kind: identity.kind,
    stage: identity.stage === "preview" ? "preview" : "production",
    appVisibility: identity.appVisibility,
    teamRole: "teamRole" in identity ? identity.teamRole : undefined,
  };
}

export async function requireViewer(): Promise<Extract<Viewer, { verified: true }> | null> {
  const viewer = await getViewer();
  if (!viewer.verified || viewer.kind !== "person") return null;
  return viewer;
}

export function isOperator(viewer: Viewer): boolean {
  if (!viewer.verified || viewer.kind !== "person") return false;
  if (process.env.NODE_ENV !== "production" && viewer.simulated) {
    if (viewer.appVisibility === "private") return true;
    if (viewer.appVisibility === "team" && viewer.teamRole === "admin") return true;
  }
  return false;
}

export function operatorDenied(viewer: Viewer): boolean {
  return !isOperator(viewer);
}

export { requireTeamRole };
