import { randomUUID } from "node:crypto";
import { getCustomer, putNotification } from "@/lib/data";
import { log } from "@/lib/log";
import { getEmailProvider } from "./index";
import { renderEmail, type EmailTemplate } from "./templates";

export async function sendTemplate(input: {
  customerId: string;
  to: string;
  template: EmailTemplate;
}): Promise<void> {
  if (!input.to) return;
  const rendered = renderEmail(input.template);
  const sent = await getEmailProvider().send({ to: input.to, subject: rendered.subject, text: rendered.text });
  await putNotification({
    id: randomUUID(),
    customer_id: input.customerId,
    channel: "email",
    template: input.template.kind,
    body: `${sent.provider}:${rendered.subject}`,
  });
}

export async function notifyCustomer(customerId: string, template: EmailTemplate): Promise<void> {
  const customer = await getCustomer(customerId);
  if (!customer?.email) return;
  try {
    await sendTemplate({ customerId, to: String(customer.email), template });
  } catch (error) {
    log.error("email send failed", { template: template.kind, reason: error instanceof Error ? error.message : "unknown" });
  }
}
