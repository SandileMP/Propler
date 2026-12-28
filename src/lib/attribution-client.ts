import {
  attributionCookie,
  attributionFromSearch,
  attributionStorageKey,
  decodeAttributionCookie,
  encodeAttributionCookie,
  keepFirstTouch,
  sanitizeAttribution,
  type Attribution,
} from "./attribution";
import { consentStateLabel, consentStorageKey, parseConsentChoice } from "./consent-choice";

function readCookie(): Attribution | null {
  const prefix = `${attributionCookie}=`;
  const part = document.cookie.split("; ").find((item) => item.startsWith(prefix));
  if (!part) return null;
  try {
    return decodeAttributionCookie(part.slice(prefix.length));
  } catch {
    return null;
  }
}

function writeCookie(value: Attribution) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${attributionCookie}=${encodeAttributionCookie(value)}; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax${secure}`;
}

export function readStoredAttribution(): Attribution | null {
  try {
    const raw = window.sessionStorage.getItem(attributionStorageKey);
    if (raw) return sanitizeAttribution(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    // Fall through to the cookie.
  }
  return readCookie();
}

export function captureFirstTouch(): Attribution {
  const existing = readStoredAttribution();
  const incoming = attributionFromSearch(window.location.search, window.location.pathname, document.referrer);
  const kept = keepFirstTouch(existing, incoming);
  const choice = parseConsentChoice(window.localStorage.getItem(consentStorageKey));
  const withConsent = sanitizeAttribution({
    ...kept,
    consent_state: choice.decided ? consentStateLabel(choice) : kept.consent_state || "denied",
  });
  window.sessionStorage.setItem(attributionStorageKey, JSON.stringify(withConsent));
  writeCookie(withConsent);
  return withConsent;
}
