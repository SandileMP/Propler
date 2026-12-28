"use client";

import { useEffect, useState } from "react";

const key = "propler_cookie_consent";

export function CookieConsent() {
  const [choice, setChoice] = useState<string | null>(null);

  useEffect(() => {
    setChoice(window.localStorage.getItem(key));
  }, []);

  useEffect(() => {
    if (choice !== "analytics") return;
    if (process.env.NEXT_PUBLIC_ANALYTICS !== "1") return;
    document.documentElement.dataset.analytics = "on";
  }, [choice]);

  if (choice) return null;

  async function save(value: "essential" | "analytics") {
    window.localStorage.setItem(key, value);
    setChoice(value);
    await fetch("/api/consent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ purpose: "analytics", granted: value === "analytics" }),
    }).catch(() => undefined);
  }

  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie consent">
      <p>Essential cookies keep sign-in working and remember the first page that brought you here, so a later sign-up can record that source. Analytics stay off unless you allow them. Read the <a href="/privacy">privacy notice</a>.</p>
      <div className="actions">
        <button className="primary" type="button" onClick={() => save("essential")}>Essential only</button>
        <button type="button" onClick={() => save("analytics")}>Allow analytics</button>
      </div>
    </div>
  );
}
