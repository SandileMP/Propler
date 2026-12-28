import { randomUUID } from "node:crypto";
import { putConsent } from "@/lib/data";

export const consentVersion = "2026-12";

export async function recordConsentEvent(input: {
  customerId?: string | null;
  subjectKey: string;
  purpose: string;
  granted: boolean;
  source: string;
}): Promise<void> {
  await putConsent({
    id: randomUUID(),
    customer_id: input.customerId ?? null,
    subject_key: input.subjectKey,
    purpose: input.purpose,
    granted: input.granted,
    version: consentVersion,
    source: input.source,
  });
}
