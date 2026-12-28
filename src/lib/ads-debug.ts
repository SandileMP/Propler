export const gtagDebugStorageKey = "propler_gtag_debug";

export type AdsConversionKind = "payment" | "registration_start" | "signup";

export type ConversionDecision = {
  fire: boolean;
  reason: string;
  event: {
    send_to: string;
    transaction_id: string;
    value?: number;
    currency?: string;
  } | null;
};

export function gtagDebugRequested(search: string): boolean {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return params.get("gtag_debug") === "1";
}

/** Decide whether a conversion would be sent. Debug logs use this and never include email or phone. */
export function conversionDecision(input: {
  kind: AdsConversionKind;
  transactionId: string;
  adsConsent: boolean;
  sendTo: string;
  tagReady: boolean;
  value?: number;
  currency?: string;
}): ConversionDecision {
  const transactionId = input.transactionId.trim();
  if (!transactionId) return { fire: false, reason: "missing transaction id", event: null };
  if (!input.adsConsent) return { fire: false, reason: "advertising measurement consent is off", event: null };
  if (!input.sendTo) return { fire: false, reason: "conversion label is not configured", event: null };
  if (!input.tagReady) return { fire: false, reason: "Google tag is not loaded", event: null };
  return {
    fire: true,
    reason: "ready",
    event: {
      send_to: input.sendTo,
      transaction_id: transactionId,
      ...(input.kind === "payment" ? { value: input.value ?? 0, currency: input.currency ?? "ZAR" } : {}),
    },
  };
}
