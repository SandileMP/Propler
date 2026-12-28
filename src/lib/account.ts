import { randomUUID } from "node:crypto";
import type { Viewer } from "./auth";
import { getCustomerByOwner, putCustomer, type Row } from "./data";

export type Customer = {
  id: string;
  owner_sub: string;
  stage: string;
  email: string;
  display_name: string;
};

type Person = Extract<Viewer, { verified: true }>;

function asCustomer(row: Row): Customer {
  return {
    id: String(row.id),
    owner_sub: String(row.owner_sub ?? ""),
    stage: String(row.stage ?? ""),
    email: String(row.email ?? ""),
    display_name: String(row.display_name ?? ""),
  };
}

export async function ensureCustomer(viewer: Person): Promise<Customer> {
  const existing = await getCustomerByOwner(viewer.sub, viewer.stage);
  if (existing) return asCustomer(existing);
  const id = randomUUID();
  const row = {
    id,
    owner_sub: viewer.sub,
    stage: viewer.stage,
    email: viewer.email,
    display_name: viewer.name,
  };
  await putCustomer(row);
  return row;
}

/** Production builds seed nothing. Kept so older imports stay valid. */
export async function ensureOperatorSamples(): Promise<void> {
  return;
}
