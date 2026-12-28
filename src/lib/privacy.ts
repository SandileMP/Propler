import { retention } from "@/config/retention";
import {
  deleteConsents,
  getCustomer,
  listConsents,
  listDocumentsByCustomer,
  listOrdersByCustomer,
  putCustomer,
  putDocument,
} from "@/lib/data";

export const privacyKinds = ["access", "correction", "deletion", "objection"] as const;

export function privacyDueAt(from = new Date()): string {
  const due = new Date(from);
  due.setUTCDate(due.getUTCDate() + 30);
  return due.toISOString();
}

export async function exportCustomerData(customerId: string): Promise<Record<string, unknown>> {
  const customer = await getCustomer(customerId);
  const orders = await listOrdersByCustomer(customerId);
  const consents = await listConsents(customerId);
  return { customer, orders, consents, retention };
}

export async function deleteCustomerData(customerId: string): Promise<void> {
  const customer = await getCustomer(customerId);
  if (customer) {
    await putCustomer({ ...customer, id: customerId, email: "", display_name: "Deleted customer" });
  }
  await deleteConsents(customerId);
  for (const doc of await listDocumentsByCustomer(customerId)) {
    await putDocument({
      ...doc,
      id: String(doc.id),
      filename: "deleted",
      content: null,
      storage_key: null,
      upload_status: "deleted",
      scan_status: "deleted",
    });
  }
}
