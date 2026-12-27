import { getViewer } from "./auth";
import { canOperate, roleFor, type AppRole } from "./roles";

export async function requireStaff(): Promise<{ sub: string; role: AppRole } | null> {
  const viewer = await getViewer();
  const role = roleFor(viewer);
  if (!viewer.verified || !canOperate(role) || !role) return null;
  return { sub: viewer.sub, role };
}
