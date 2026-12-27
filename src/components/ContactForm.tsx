"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const confirmation = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (status === "saved") confirmation.current?.scrollIntoView({ block: "center" });
  }, [status]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const phone = String(data.get("phone") ?? "").trim();
    const text = String(data.get("message") ?? "").trim();
    const website = String(data.get("website") ?? "").trim();
    const consent = data.get("consent") === "yes";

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
    if (!text) {
      setStatus("error");
      setMessage("Enter a message.");
      return;
    }
    if (!consent) {
      setStatus("error");
      setMessage("Confirm that we may use these details to reply to you.");
      return;
    }

    setStatus("sending");
    setMessage("");
    const payload: { name: string; email: string; phone?: string; message: string; consent: true; website: string } = {
      name,
      email,
      message: text,
      consent: true,
      website,
    };
    if (phone) payload.phone = phone;

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!response.ok || body?.ok !== true) {
        setStatus("error");
        setMessage(body?.error || "We could not send that message. Check the details and try again.");
        return;
      }
      setStatus("saved");
    } catch {
      setStatus("error");
      setMessage("We could not send that message. Try again.");
    }
  }

  if (status === "saved") {
    return <p className="ok" role="status" ref={confirmation} tabIndex={-1}>Thanks. Your message has been sent.</p>;
  }

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="contact-name">Name</label>
        <input id="contact-name" name="name" type="text" autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="contact-email">Email address</label>
        <input id="contact-email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="contact-phone">Phone (optional)</label>
        <input id="contact-phone" name="phone" type="tel" autoComplete="tel" />
      </div>
      <div className="field">
        <label htmlFor="contact-message">Message</label>
        <textarea id="contact-message" name="message" required />
      </div>
      <div className="check">
        <input id="contact-consent" name="consent" type="checkbox" value="yes" />
        <label htmlFor="contact-consent">Yes, Propler may use these details to reply to this message. Read the <a href="/privacy">privacy notice</a>.</label>
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {status === "error" ? <p className="error" role="alert">{message}</p> : null}
      <button className="primary" type="submit" disabled={status === "sending"}>{status === "sending" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
