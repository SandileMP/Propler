import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";

export const consentVersion = "2026-12";

export async function recordConsentEvent(input: {
  customerId?: string | null;
  subjectKey: string;
  purpose: string;
  granted: boolean;
  source: string;
}): Promise<void> {
  await sql(
    `insert into consent_events (id, customer_id, subject_key, purpose, granted, version, source)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [randomUUID(), input.customerId ?? null, input.subjectKey, input.purpose, input.granted, consentVersion, input.source],
  );
}
