export const consentStorageKey = "propler_cookie_consent";
export const consentCookie = "propler_consent";

export type ConsentChoice = {
  analytics: boolean;
  ads: boolean;
  personalization: boolean;
  decided: boolean;
};

export const deniedConsent: ConsentChoice = {
  analytics: false,
  ads: false,
  personalization: false,
  decided: false,
};

export function consentStateLabel(choice: ConsentChoice): string {
  if (choice.personalization) return "ads_personalization";
  if (choice.ads) return "ads";
  if (choice.analytics) return "analytics";
  return "denied";
}

export function parseConsentChoice(raw: string | null | undefined): ConsentChoice {
  let value = String(raw ?? "").trim();
  if (!value) return { ...deniedConsent };
  if (value.includes("%")) {
    try { value = decodeURIComponent(value); } catch { /* keep the raw value */ }
  }
  if (value === "analytics") return { analytics: true, ads: false, personalization: false, decided: true };
  if (value === "essential") return { analytics: false, ads: false, personalization: false, decided: true };
  try {
    const parsed = JSON.parse(value) as Partial<ConsentChoice>;
    const ads = parsed.ads === true;
    return {
      analytics: parsed.analytics === true,
      ads,
      personalization: ads && parsed.personalization === true,
      decided: parsed.decided !== false,
    };
  } catch {
    return { ...deniedConsent };
  }
}

export function consentFromCookieHeader(header: string | null): ConsentChoice {
  if (!header) return { ...deniedConsent };
  const prefix = `${consentCookie}=`;
  const part = header.split(";").map((item) => item.trim()).find((item) => item.startsWith(prefix));
  if (!part) return { ...deniedConsent };
  try {
    return parseConsentChoice(decodeURIComponent(part.slice(prefix.length)));
  } catch {
    return { ...deniedConsent };
  }
}

export const consentModeDefault = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
} as const;

export function consentModeUpdate(choice: ConsentChoice) {
  return {
    ad_storage: choice.ads ? "granted" : "denied",
    ad_user_data: choice.ads ? "granted" : "denied",
    ad_personalization: choice.personalization ? "granted" : "denied",
    analytics_storage: choice.analytics ? "granted" : "denied",
  } as const;
}
