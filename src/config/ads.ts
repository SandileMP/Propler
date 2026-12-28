/** Google Ads tag stays off unless GOOGLE_ADS_TAG_ID is set. Labels are the part after the slash. */
export function googleAdsTagId(): string {
  return process.env.GOOGLE_ADS_TAG_ID?.trim() ?? "";
}

export function googleAdsEnabled(): boolean {
  return /^AW-\d+$/.test(googleAdsTagId());
}

export type AdsConversionKind = "payment" | "registration_start" | "signup";

function labelKey(kind: AdsConversionKind): string {
  if (kind === "payment") return "GOOGLE_ADS_LABEL_PAYMENT";
  if (kind === "registration_start") return "GOOGLE_ADS_LABEL_REG_START";
  return "GOOGLE_ADS_LABEL_SIGNUP";
}

/** Accept the label alone, or a full AW-…/label value, and keep only the label. */
export function googleAdsLabel(kind: AdsConversionKind): string {
  const raw = process.env[labelKey(kind)]?.trim() ?? "";
  if (!raw) return "";
  const label = raw.includes("/") ? raw.slice(raw.lastIndexOf("/") + 1).trim() : raw;
  return /^[A-Za-z0-9_-]+$/.test(label) ? label : "";
}

export function googleAdsSendTo(kind: AdsConversionKind): string {
  const tag = googleAdsTagId();
  const label = googleAdsLabel(kind);
  if (!googleAdsEnabled() || !label) return "";
  return `${tag}/${label}`;
}

export function googleAdsClientConfig() {
  return {
    payment: googleAdsSendTo("payment"),
    registration_start: googleAdsSendTo("registration_start"),
    signup: googleAdsSendTo("signup"),
  };
}

/** Inline boot script. Empty when the tag is disabled, so no Google script is emitted. */
export function googleAdsBootScript(consentDefault: Record<string, string>): string {
  if (!googleAdsEnabled()) return "";
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',${JSON.stringify(consentDefault)});window.__PROPLER_ADS=${JSON.stringify(googleAdsClientConfig())};`;
}

export function googleAdsScriptSrc(): string {
  const tag = googleAdsTagId();
  if (!googleAdsEnabled()) return "";
  return `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tag)}`;
}
