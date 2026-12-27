"use client";

import { FormEvent, useState } from "react";

function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function WaitlistForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const honeypot = String(data.get("company_website") ?? "").trim();
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const name = String(data.get("name") ?? "").trim();
    const interest = String(data.get("interest") ?? "").trim();
    const consent = data.get("consent") === "yes";

    if (honeypot) {
      setStatus("saved");
      return;
    }
    if (!validEmail(email)) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }
    if (!consent) {
      setStatus("error");
      setMessage("Confirm that we may contact you about this service.");
      return;
    }

    setStatus("sending");
    setMessage("");
    const payload: { email: string; name?: string; interest?: string; consent: true; source: string } = {
      email,
      consent: true,
      source: "waitlist",
    };
    if (name) payload.name = name;
    if (interest) payload.interest = interest;

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        setStatus("error");
        setMessage("We could not save that request. Check the email address and try again.");
        return;
      }
      setStatus("saved");
    } catch {
      setStatus("error");
      setMessage("We could not save that request. Try again.");
    }
  }

  if (status === "saved") {
    return <p className="ok" role="status">You are on the waitlist.</p>;
  }

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="name">Name (optional)</label>
        <input id="name" name="name" type="text" autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="interest">Service interest (optional)</label>
        <textarea id="interest" name="interest" placeholder="For example: register a new company, or compliance for a company I already have" />
      </div>
      <div className="check">
        <input id="consent" name="consent" type="checkbox" value="yes" required />
        <label htmlFor="consent">I agree that Propler may use these details to contact me about this service. This is not marketing consent.</label>
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="company_website">Company website</label>
        <input id="company_website" name="company_website" tabIndex={-1} autoComplete="off" />
      </div>
      <p className="hint">Read the <a href="/privacy">privacy notice</a> before you join.</p>
      {status === "error" ? <p className="error" role="alert">{message}</p> : null}
      <button className="primary" type="submit" disabled={status === "sending"}>{status === "sending" ? "Saving…" : "Join the waitlist"}</button>
    </form>
  );
}
