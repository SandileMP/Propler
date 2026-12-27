import { retention } from "@/config/retention";
import { sql, sqlOne } from "@/lib/db";

export const privacyKinds = ["access", "correction", "deletion", "objection"] as const;

export function privacyDueAt(from = new Date()): string {
  const due = new Date(from);
  due.setUTCDate(due.getUTCDate() + 30);
  return due.toISOString();
}

export async function exportCustomerData(customerId: string): Promise<Record<string, unknown>> {
  const customer = await sqlOne("select id, email, display_name, created_at from customers where id = $1", [customerId]);
  const orders = await sql("select id, kind, status, amount_cents, created_at from orders where customer_id = $1", [customerId]);
  const consents = await sql("select purpose, granted, version, source, created_at from consent_events where customer_id = $1 order by created_at", [customerId]);
  return { customer, orders, consents, retention };
}

export async function deleteCustomerData(customerId: string): Promise<void> {
  await sql("update customers set email = '', display_name = 'Deleted customer' where id = $1", [customerId]);
  await sql("delete from consent_events where customer_id = $1", [customerId]);
  await sql("update documents set filename = 'deleted', content = null, storage_key = null, upload_status = 'deleted', scan_status = 'deleted' where customer_id = $1", [customerId]);
}
