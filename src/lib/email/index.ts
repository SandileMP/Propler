import type { EmailProvider } from "./provider";
import { SampleEmailProvider } from "./sample";
import { SesEmailProvider, sesConfigured } from "./ses";

export function getEmailProvider(): EmailProvider {
  const selected = process.env.EMAIL_PROVIDER?.trim();
  if (sesConfigured() && selected !== "sample") return new SesEmailProvider();
  if (process.env.NODE_ENV === "production" || process.env.CHECKOUT_ENABLED?.trim().toLowerCase() === "true") {
    throw new Error("SES_FROM_ADDRESS is required when checkout is enabled.");
  }
  return new SampleEmailProvider();
}

export { sesConfigured } from "./ses";
