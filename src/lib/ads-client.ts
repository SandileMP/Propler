"use client";

import { conversionDecision, gtagDebugRequested, gtagDebugStorageKey, type AdsConversionKind } from "./ads-debug";
import { consentStateLabel, consentStorageKey, parseConsentChoice } from "./consent-choice";

type AdsWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  __PROPLER_ADS?: { payment: string; registration_start: string; signup: string };
};

function adsConsent(): boolean {
  return parseConsentChoice(window.localStorage.getItem(consentStorageKey)).ads;
}

export function gtagDebugEnabled(): boolean {
  if (gtagDebugRequested(window.location.search)) {
    window.sessionStorage.setItem(gtagDebugStorageKey, "1");
    return true;
  }
  return window.sessionStorage.getItem(gtagDebugStorageKey) === "1";
}

export function logGtagDebug(entry: Record<string, unknown>) {
  if (!gtagDebugEnabled()) return;
  console.info("[propler gtag]", entry);
  window.dispatchEvent(new CustomEvent("propler-gtag-debug", { detail: entry }));
}

export function fireAdsConversion(kind: AdsConversionKind, transactionId: string, extra?: { value?: number; currency?: string; email?: string; phone?: string }) {
  const config = (window as AdsWindow).__PROPLER_ADS;
  const sendTo = config?.[kind] ?? "";
  const gtag = (window as AdsWindow).gtag;
  const decision = conversionDecision({
    kind,
    transactionId,
    adsConsent: adsConsent(),
    sendTo,
    tagReady: typeof gtag === "function",
    value: extra?.value,
    currency: extra?.currency,
  });
  logGtagDebug({
    kind,
    fire: decision.fire,
    reason: decision.reason,
    event: decision.event,
    consent: consentStateLabel(parseConsentChoice(window.localStorage.getItem(consentStorageKey))),
  });
  if (!decision.fire || !decision.event || !gtag) return;
  if (kind === "payment" && extra?.email) {
    gtag("set", "user_data", {
      email: extra.email,
      ...(extra.phone ? { phone_number: extra.phone } : {}),
    });
  }
  gtag("event", "conversion", decision.event);
  window.dispatchEvent(new CustomEvent("propler-conversion", { detail: { kind, transactionId, consent: consentStateLabel(parseConsentChoice(window.localStorage.getItem(consentStorageKey))) } }));
}
