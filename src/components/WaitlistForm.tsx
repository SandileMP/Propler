"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { AttributionFields } from "@/components/AttributionFields";

const interests = [
  { value: "registration", label: "Registration" },
  { value: "compliance", label: "Compliance" },
  { value: "domain-email", label: "Domain and email" },
] as const;

function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function WaitlistForm({ checkoutOpen = false }: { checkoutOpen?: boolean }) {
  const [status, setStatus] = useState<"idle" | "sending" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const confirmation = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (status === "saved") confirmation.current?.scrollIntoView({ block: "center" });
  }, [status]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const phone = String(data.get("phone") ?? "").trim();
    const website = String(data.get("website") ?? "").trim();
    const consent = data.get("consent") === "yes";
    const marketing = data.get("marketing") === "yes";
    const selected = interests.map((item) => item.value).filter((value) => data.get(`interest-${value}`) === "yes");

    if (!name) {
      setStatus("error");
      setMessage("Enter your name.");
      return;
    }
    if (!validEmail(email)) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }
    if (!consent) {
      setStatus("error");
      setMessage("Confirm that we may use your details for waitlist and launch updates.");
      return;
    }

    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          interests: selected,
          consent: true,
          marketing,
          website,
          source: window.location.pathname,
          utm_source: String(data.get("utm_source") ?? ""),
          utm_medium: String(data.get("utm_medium") ?? ""),
          utm_campaign: String(data.get("utm_campaign") ?? ""),
          utm_content: String(data.get("utm_content") ?? ""),
          utm_term: String(data.get("utm_term") ?? ""),
          ref: String(data.get("ref") ?? ""),
          referrer: String(data.get("referrer") ?? ""),
          landing_path: String(data.get("landing_path") ?? ""),
          captured_at: String(data.get("captured_at") ?? ""),
          gclid: String(data.get("gclid") ?? ""),
          gbraid: String(data.get("gbraid") ?? ""),
          wbraid: String(data.get("wbraid") ?? ""),
          click_at: String(data.get("click_at") ?? ""),
          consent_state: String(data.get("consent_state") ?? ""),
          heard_about: String(data.get("heard_about") ?? ""),
          heard_about_other: String(data.get("heard_about_other") ?? ""),
        }),
      });
      const body = await response.json().catch(() => null) as { ok?: boolean; error?: string; id?: string } | null;
      if (!response.ok || body?.ok !== true) {
        setStatus("error");
        setMessage(body?.error || "We could not save that request. Check the details and try again.");
        return;
      }
      if (body.id) {
        const { fireAdsConversion } = await import("@/lib/ads-client");
        fireAdsConversion("signup", body.id);
      }
      setStatus("saved");
    } catch {
      setStatus("error");
      setMessage("We could not save that request. Try again.");
    }
  }

  if (status === "saved") {
    return (
      <p className="ok" role="status" ref={confirmation} tabIndex={-1}>
        You&apos;re on the Propler waitlist. {checkoutOpen ? "Checkout is open if you want to register a company now." : "We'll let you know when we open."} In the meantime, read our free <a href="/credit-score/good-credit-score">credit score guide</a>.
      </p>
    );
  }

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="waitlist-name">Name</label>
        <input id="waitlist-name" name="name" type="text" autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="waitlist-email">Email address</label>
        <input id="waitlist-email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="waitlist-phone">Phone (optional)</label>
        <input id="waitlist-phone" name="phone" type="tel" autoComplete="tel" />
      </div>
      <fieldset>
        <legend>Interests</legend>
        {interests.map((item) => (
          <div className="check" key={item.value}>
            <input id={`interest-${item.value}`} name={`interest-${item.value}`} type="checkbox" value="yes" />
            <label htmlFor={`interest-${item.value}`}>{item.label}</label>
          </div>
        ))}
      </fieldset>
      <div className="check">
        <input id="waitlist-consent" name="consent" type="checkbox" value="yes" />
        <label htmlFor="waitlist-consent">Yes, Propler may use my details to manage the waitlist and send waitlist and launch updates. I can opt out or ask for deletion through the contact form.</label>
      </div>
      <div className="check">
        <input id="waitlist-marketing" name="marketing" type="checkbox" value="yes" />
        <label htmlFor="waitlist-marketing">Yes, send me marketing emails from Propler about credit, business setup and compliance. I can unsubscribe at any time.</label>
      </div>
      <AttributionFields askHeardAbout />
      <div className="hp" aria-hidden="true">
        <label htmlFor="waitlist-website">Website</label>
        <input id="waitlist-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <p className="hint">Propler will use your name and email address to manage the waitlist and send you waitlist and launch updates. Read our <a href="/privacy">privacy notice</a>.</p>
      {status === "error" ? <p className="error" role="alert">{message}</p> : null}
      <button className="primary" type="submit" disabled={status === "sending"}>{status === "sending" ? "Saving…" : "Join the waitlist"}</button>
    </form>
  );
}
