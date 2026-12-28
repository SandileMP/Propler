import { siteOrigin } from "@/config/origin";

/** Absolute origin Paystack can redirect back to. */
export function paymentOrigin(): string {
  const fromEnv = process.env.SITE_ORIGIN?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if ((process.env.CURSOR_APP_ID?.trim() ?? "") !== "") return "https://business-setup.apps.grok.bot";
  if (process.env.NODE_ENV === "production") return siteOrigin();
  return "http://127.0.0.1:3000";
}

export function paystackCallbackUrl(orderId: string): string {
  return `${paymentOrigin()}/start/pay/${orderId}/callback`;
}

export function paystackWebhookUrl(): string {
  return `${paymentOrigin()}/api/paystack/webhook`;
}

export function isPaystackCheckoutUrl(url: string): boolean {
  return /^https:\/\/checkout\.paystack\.com\/[A-Za-z0-9]+$/.test(url);
}
