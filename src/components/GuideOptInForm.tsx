"use client";

import { FormEvent, useState } from "react";
import { AttributionFields } from "@/components/AttributionFields";

function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function GuideOptInForm({ label, consent, cta }: { label: string; consent: string; cta: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const consent = data.get("consent") === "yes";
    if (!validEmail(email)) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }
    if (!consent) {
      setStatus("error");
      setMessage("Tick the box if you want these emails.");
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      const response = await fetch("/api/credit-opt-in", {
        method: "POST",
        headers: { accept: "application/json" },
        body: data,
      });
      const body = await response.json().catch(() => null) as { ok?: boolean; id?: string } | null;
      if (!response.ok || body?.ok !== true) {
        setStatus("error");
        setMessage("We could not save that request. Try again.");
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
    return <p className="ok" role="status">You are on the list for the free guides.</p>;
  }

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="guide-email">{label}</label>
        <input id="guide-email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="check">
        <input id="guide-consent" name="consent" type="checkbox" value="yes" />
        <label htmlFor="guide-consent">{consent}</label>
      </div>
      <AttributionFields />
      {status === "error" ? <p className="error" role="alert">{message}</p> : null}
      <button className="primary" type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Saving…" : cta}
      </button>
    </form>
  );
}
