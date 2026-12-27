import { ensureCustomer } from "./account";
import { requireViewer } from "./auth";

export async function requireCustomer() {
  const viewer = await requireViewer();
  if (!viewer) return null;
  const customer = await ensureCustomer(viewer);
  return { viewer, customer };
}
