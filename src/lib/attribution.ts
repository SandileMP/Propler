export const attributionCookie = "propler_attr";
export const attributionStorageKey = "propler_attr";

export const heardAboutOptions = [
  { value: "linkedin", label: "LinkedIn" },
  { value: "x", label: "X" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "google_search", label: "Google search" },
  { value: "friend_or_colleague", label: "Friend or colleague" },
  { value: "accountant_or_partner", label: "Accountant or partner" },
  { value: "other", label: "Other" },
] as const;

export type Attribution = {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  ref: string;
  referrer: string;
  landing_path: string;
  captured_at: string;
  heard_about: string;
  heard_about_other: string;
  gclid: string;
  gbraid: string;
  wbraid: string;
  click_at: string;
  consent_state: string;
};

const tokenFields = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref"] as const;
const clickFields = ["gclid", "gbraid", "wbraid", "click_at", "consent_state"] as const;
const piiKeys = new Set(["email", "name", "full_name", "fullname", "phone", "mobile", "token", "first_name", "last_name"]);

export function emptyAttribution(): Attribution {
  return {
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    utm_content: "",
    utm_term: "",
    ref: "",
    referrer: "",
    landing_path: "",
    captured_at: "",
    heard_about: "",
    heard_about_other: "",
    gclid: "",
    gbraid: "",
    wbraid: "",
    click_at: "",
    consent_state: "",
  };
}

/** Google click ids keep their original case. Emails and oversized values are dropped. */
export function cleanClickId(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw || raw.length > 200) return "";
  if (!/^[A-Za-z0-9._~-]+$/.test(raw)) return "";
  if (raw.includes("@")) return "";
  return raw;
}

function cleanConsentState(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase();
  if (raw === "ads" || raw === "ads_personalization" || raw === "denied" || raw === "analytics") return raw;
  return "";
}

/** Lowercase campaign tokens only. Anything else is dropped. */
export function cleanAttributionToken(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw || raw.length > 100) return "";
  if (!/^[a-z0-9_]+$/.test(raw)) return "";
  if (raw.includes("@")) return "";
  return raw;
}

function looksLikeEmail(value: string): boolean {
  return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(value);
}

function cleanLandingPath(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.length > 800) return "";
  const url = new URL(raw, "https://propler.co.za");
  if (looksLikeEmail(url.pathname)) return "";
  const kept = new URLSearchParams();
  for (const [key, item] of url.searchParams.entries()) {
    const name = key.trim().toLowerCase();
    if (piiKeys.has(name) || looksLikeEmail(item) || looksLikeEmail(name)) continue;
    kept.append(key, item);
  }
  const query = kept.toString();
  const path = `${url.pathname}${query ? `?${query}` : ""}`;
  return path.length > 500 || looksLikeEmail(path) ? "" : path;
}

function cleanReferrer(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw || raw.length > 500) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    if (looksLikeEmail(url.pathname) || looksLikeEmail(url.hostname)) return "";
    url.username = "";
    url.password = "";
    const kept = new URLSearchParams();
    for (const [key, item] of url.searchParams.entries()) {
      const name = key.trim().toLowerCase();
      if (piiKeys.has(name) || looksLikeEmail(item) || looksLikeEmail(name)) continue;
      kept.append(key, item);
    }
    url.search = kept.toString();
    url.hash = "";
    const cleaned = url.toString();
    return cleaned.length > 500 || looksLikeEmail(cleaned) ? "" : cleaned;
  } catch {
    return "";
  }
}

function cleanCapturedAt(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw || Number.isNaN(Date.parse(raw))) return "";
  return new Date(raw).toISOString();
}

function cleanHeardAbout(value: unknown): string {
  const raw = cleanAttributionToken(value);
  return heardAboutOptions.some((option) => option.value === raw) ? raw : "";
}

function cleanOther(value: unknown): string {
  const raw = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!raw || raw.length > 100 || looksLikeEmail(raw)) return "";
  return raw;
}

export function sanitizeAttribution(input: Record<string, unknown> | null | undefined): Attribution {
  const source = input ?? {};
  const heard = cleanHeardAbout(source.heard_about);
  return {
    utm_source: cleanAttributionToken(source.utm_source),
    utm_medium: cleanAttributionToken(source.utm_medium),
    utm_campaign: cleanAttributionToken(source.utm_campaign),
    utm_content: cleanAttributionToken(source.utm_content),
    utm_term: cleanAttributionToken(source.utm_term),
    ref: cleanAttributionToken(source.ref),
    referrer: cleanReferrer(source.referrer),
    landing_path: cleanLandingPath(source.landing_path),
    captured_at: cleanCapturedAt(source.captured_at),
    heard_about: heard,
    heard_about_other: heard === "other" ? cleanOther(source.heard_about_other) : "",
    gclid: cleanClickId(source.gclid),
    gbraid: cleanClickId(source.gbraid),
    wbraid: cleanClickId(source.wbraid),
    click_at: cleanCapturedAt(source.click_at),
    consent_state: cleanConsentState(source.consent_state),
  };
}

export function attributionFromSearch(search: string, path: string, referrer: string, capturedAt = new Date().toISOString()): Attribution {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return sanitizeAttribution({
    utm_source: params.get("utm_source"),
    utm_medium: params.get("utm_medium"),
    utm_campaign: params.get("utm_campaign"),
    utm_content: params.get("utm_content"),
    utm_term: params.get("utm_term"),
    ref: params.get("ref"),
    gclid: params.get("gclid"),
    gbraid: params.get("gbraid"),
    wbraid: params.get("wbraid"),
    click_at: params.get("gclid") || params.get("gbraid") || params.get("wbraid") ? capturedAt : "",
    referrer,
    landing_path: `${path}${search || ""}`,
    captured_at: capturedAt,
  });
}

/** Keep the first captured touch. Later pages do not replace it. */
export function keepFirstTouch(existing: Attribution | null, incoming: Attribution): Attribution {
  if (existing?.captured_at) return sanitizeAttribution(existing);
  return sanitizeAttribution(incoming);
}

export function attributionFromForm(form: FormData): Attribution {
  const input: Record<string, unknown> = {};
  for (const key of [...tokenFields, ...clickFields, "referrer", "landing_path", "captured_at", "heard_about", "heard_about_other"]) {
    input[key] = form.get(key);
  }
  return sanitizeAttribution(input);
}

export function attributionFromRecord(input: Record<string, unknown> | null | undefined): Attribution {
  return sanitizeAttribution(input);
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(raw: string): string {
  const padded = raw.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((raw.length + 3) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Cookie-safe encoding. JSON commas are not stored raw. */
export function encodeAttributionCookie(value: Attribution): string {
  return toBase64Url(JSON.stringify(sanitizeAttribution(value)));
}

export function decodeAttributionCookie(raw: string): Attribution {
  const value = raw.trim();
  if (!value) return emptyAttribution();
  try {
    return sanitizeAttribution(JSON.parse(fromBase64Url(value)) as Record<string, unknown>);
  } catch {
    try {
      return sanitizeAttribution(JSON.parse(decodeURIComponent(value)) as Record<string, unknown>);
    } catch {
      return emptyAttribution();
    }
  }
}

export function attributionFromCookieHeader(header: string | null): Attribution {
  if (!header) return emptyAttribution();
  const prefix = `${attributionCookie}=`;
  const part = header.split(";").map((item) => item.trim()).find((item) => item.startsWith(prefix));
  if (!part) return emptyAttribution();
  return decodeAttributionCookie(part.slice(prefix.length));
}

/** Prefer the stored first touch. Heard-about answers still come from the form. */
export function resolveAttribution(submitted: Attribution, stored: Attribution): Attribution {
  const base = stored.captured_at ? stored : submitted;
  return sanitizeAttribution({
    ...base,
    heard_about: submitted.heard_about || base.heard_about,
    heard_about_other: submitted.heard_about_other || base.heard_about_other,
    consent_state: submitted.consent_state || base.consent_state,
  });
}

export function attributionFromRequest(request: Request, submitted: Attribution): Attribution {
  return resolveAttribution(submitted, attributionFromCookieHeader(request.headers.get("cookie")));
}

export function hasAttribution(value: Attribution): boolean {
  return Boolean(value.captured_at || value.utm_source || value.landing_path || value.heard_about || value.gclid || value.gbraid || value.wbraid);
}

export function attributionFields(value: Attribution): Record<string, string> {
  const clean = sanitizeAttribution(value);
  return { ...clean };
}
