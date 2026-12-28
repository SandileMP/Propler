import { randomUUID } from "node:crypto";
import { writeAuditRow } from "./data";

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
  await writeAuditRow({
    id: randomUUID(),
    order_id: input.orderId ?? null,
    actor_sub: input.actor,
    action: input.action,
    detail: input.detail ?? "",
    entity_type: input.entityType ?? "",
    entity_id: input.entityId ?? "",
    before_json: input.before ?? {},
    after_json: input.after ?? {},
  });
}
