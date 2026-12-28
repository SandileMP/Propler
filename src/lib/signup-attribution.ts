import {
  attributionFields,
  hasAttribution,
  sanitizeAttribution,
  type Attribution,
} from "./attribution";
import {
  deletePendingAttribution,
  getCustomer,
  getCustomerByEmail,
  getPendingAttribution,
  putCustomer,
  putPendingAttribution,
  type Row,
} from "./data";
import { ttlAfter } from "./store";

function mergedAttribution(existing: Row, incoming: Attribution): Record<string, string> | null {
  const current = sanitizeAttribution(existing);
  const next = sanitizeAttribution(incoming);
  if (!current.captured_at && hasAttribution(next)) {
    return {
      ...attributionFields(next),
      heard_about: next.heard_about || current.heard_about,
      heard_about_other: next.heard_about_other || current.heard_about_other,
    };
  }
  if (!current.heard_about && next.heard_about) {
    return {
      ...attributionFields(current),
      heard_about: next.heard_about,
      heard_about_other: next.heard_about_other,
    };
  }
  return null;
}

export async function rememberSignupAttribution(email: string, attribution: Attribution): Promise<void> {
  const clean = sanitizeAttribution(attribution);
  if (!hasAttribution(clean) && !clean.heard_about) return;
  const customer = await getCustomerByEmail(email);
  if (!customer) {
    await putPendingAttribution(email, attributionFields(clean), ttlAfter(30 * 24 * 60 * 60));
    return;
  }
  const patch = mergedAttribution(customer, clean);
  if (!patch) return;
  await putCustomer({ ...customer, ...patch });
  await deletePendingAttribution(email);
}

export async function rememberCustomerAttribution(customerId: string, attribution: Attribution): Promise<void> {
  const customer = await getCustomer(customerId);
  if (!customer) return;
  const patch = mergedAttribution(customer, attribution);
  if (!patch) return;
  await putCustomer({ ...customer, ...patch });
  if (customer.email) await deletePendingAttribution(String(customer.email));
}

export async function attachPendingAttribution(customer: Row): Promise<Row> {
  const email = String(customer.email ?? "");
  if (!email) return customer;
  const pending = await getPendingAttribution(email);
  if (!pending) return customer;
  const patch = mergedAttribution(customer, sanitizeAttribution(pending));
  await deletePendingAttribution(email);
  if (!patch) return customer;
  const next = { ...customer, ...patch };
  await putCustomer(next);
  return next;
}
