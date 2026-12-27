import { randomUUID } from "node:crypto";
import { sql } from "./db";

export async function writeAudit(input: {
  actor: string;
  action: string;
  detail?: string;
  orderId?: string | null;
  entityType?: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
}): Promise<void> {
  await sql(
    `insert into audit_events (id, order_id, actor_sub, action, detail, entity_type, entity_id, before_json, after_json)
     values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb)`,
    [
      randomUUID(),
      input.orderId ?? null,
      input.actor,
      input.action,
      input.detail ?? "",
      input.entityType ?? "",
      input.entityId ?? "",
      JSON.stringify(input.before ?? {}),
      JSON.stringify(input.after ?? {}),
    ],
  );
}
