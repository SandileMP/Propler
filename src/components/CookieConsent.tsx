"use client";

import { useEffect, useState } from "react";
import {
  consentCookie,
  consentModeUpdate,
  consentStateLabel,
  consentStorageKey,
  parseConsentChoice,
  type ConsentChoice,
} from "@/lib/consent-choice";

function writeConsent(choice: ConsentChoice) {
  const encoded = encodeURIComponent(JSON.stringify(choice));
  window.localStorage.setItem(consentStorageKey, JSON.stringify(choice));
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${consentCookie}=${encoded}; Path=/; Max-Age=${60 * 60 * 24 * 180}; SameSite=Lax${secure}`;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  gtag?.("consent", "update", consentModeUpdate(choice));
  window.dispatchEvent(new CustomEvent("propler-consent", { detail: consentStateLabel(choice) }));
  void import("@/lib/ads-client").then(({ logGtagDebug }) => {
    logGtagDebug({ kind: "consent", fire: choice.ads, reason: choice.ads ? "advertising measurement granted" : "advertising measurement denied", event: null });
  });
}

export function CookieConsent({ forceOpen = false }: { forceOpen?: boolean }) {
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [analytics, setAnalytics] = useState(false);
  const [ads, setAds] = useState(false);
  const [personalization, setPersonalization] = useState(false);

  useEffect(() => {
    if (!forceOpen && window.location.pathname === "/cookie-choices") {
      setChoice({ analytics: false, ads: false, personalization: false, decided: true });
      return;
    }
    const stored = parseConsentChoice(window.localStorage.getItem(consentStorageKey));
    setChoice(stored.decided && !forceOpen ? stored : { ...stored, decided: false });
    setAnalytics(stored.analytics);
    setAds(stored.ads);
    setPersonalization(stored.personalization);
  }, [forceOpen]);

  if (!choice || choice.decided) return null;

  async function save(next: ConsentChoice) {
    writeConsent(next);
    setChoice(next);
    await fetch("/api/consent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        purposes: {
          analytics: next.analytics,
          advertising: next.ads,
          ad_personalization: next.personalization,
        },
      }),
    }).catch(() => undefined);
  }

  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie consent">
      <p>Essential cookies keep sign-in working and remember the first page that brought you here. Analytics and advertising measurement stay off unless you allow them. Ad personalisation is a separate choice. Read the <a href="/privacy">privacy notice</a>.</p>
      <div className="check">
        <input id="consent-analytics" type="checkbox" checked={analytics} onChange={(event) => setAnalytics(event.target.checked)} />
        <label htmlFor="consent-analytics">Allow analytics</label>
      </div>
      <div className="check">
        <input id="consent-ads" type="checkbox" checked={ads} onChange={(event) => {
          setAds(event.target.checked);
          if (!event.target.checked) setPersonalization(false);
        }} />
        <label htmlFor="consent-ads">Allow advertising measurement</label>
      </div>
      <div className="check">
        <input id="consent-personalization" type="checkbox" checked={personalization} disabled={!ads} onChange={(event) => setPersonalization(event.target.checked)} />
        <label htmlFor="consent-personalization">Allow ad personalisation</label>
      </div>
      <div className="actions">
        <button className="primary" type="button" onClick={() => save({ analytics: false, ads: false, personalization: false, decided: true })}>Essential only</button>
        <button type="button" onClick={() => save({ analytics, ads, personalization: ads && personalization, decided: true })}>Save choices</button>
      </div>
    </div>
  );
}
