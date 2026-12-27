import { headers } from "next/headers";
import { getIdentity, requireTeamRole } from "../../cursor/identity.js";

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

export async function getViewer(): Promise<Viewer> {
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

/** Operators are team admins. The owner of a private app can open the queue so v1 can be tested. */
export function isOperator(viewer: Viewer): boolean {
  if (!viewer.verified || viewer.kind !== "person") return false;
  if (viewer.appVisibility === "private") return true;
  if (viewer.appVisibility === "team" && viewer.teamRole === "admin") return true;
  return false;
}

export function operatorDenied(viewer: Viewer): boolean {
  return !isOperator(viewer);
}

export { requireTeamRole };
