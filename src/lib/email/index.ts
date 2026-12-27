import type { EmailProvider } from "./provider";
import { SampleEmailProvider } from "./sample";
import { SesEmailProvider, sesConfigured } from "./ses";

export function getEmailProvider(): EmailProvider {
  const selected = process.env.EMAIL_PROVIDER?.trim();
  if (selected === "sample" || !sesConfigured()) return new SampleEmailProvider();
  if (selected && selected !== "ses") return new SampleEmailProvider();
  return new SesEmailProvider();
}

export { sesConfigured } from "./ses";
