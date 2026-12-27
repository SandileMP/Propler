import { brand } from "@/config/brand";

export type EmailTemplate =
  | { kind: "order_confirmation"; orderId: string; amountLabel: string }
  | { kind: "document_request"; item: string }
  | { kind: "deadline_reminder"; title: string; dueOn: string; daysBefore: number }
  | { kind: "receipt"; reference: string; amountLabel: string }
  | { kind: "dunning"; subscription: string };

export function renderEmail(template: EmailTemplate): { subject: string; text: string } {
  if (template.kind === "order_confirmation") {
    return {
      subject: `${brand.name} order ${template.orderId}`,
      text: `${brand.name} received order ${template.orderId} for ${template.amountLabel}. Staff submit filings manually. This message is not a government receipt.`,
    };
  }
  if (template.kind === "document_request") {
    return {
      subject: `${brand.name} needs a document`,
      text: `${brand.name} needs ${template.item}. Upload it from your account. Do not email identity documents.`,
    };
  }
  if (template.kind === "deadline_reminder") {
    return {
      subject: `${brand.name} reminder: ${template.title}`,
      text: `${template.title} is due on ${template.dueOn}. This reminder is ${template.daysBefore} day${template.daysBefore === 1 ? "" : "s"} before the deadline. ${brand.name} does not file it automatically.`,
    };
  }
  if (template.kind === "receipt") {
    return {
      subject: `${brand.name} receipt ${template.reference}`,
      text: `${brand.name} recorded payment ${template.reference} for ${template.amountLabel}.`,
    };
  }
  return {
    subject: `${brand.name} payment failed`,
    text: `The last renewal for ${template.subscription} failed. Update the card from the billing page.`,
  };
}
