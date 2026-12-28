"use client";

import { useEffect, useState } from "react";
import { gtagDebugEnabled } from "@/lib/ads-client";

type DebugEntry = {
  kind?: string;
  fire?: boolean;
  reason?: string;
  event?: { send_to?: string; transaction_id?: string } | null;
};

export function AdsDebug() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<DebugEntry[]>([]);

  useEffect(() => {
    setOpen(gtagDebugEnabled());
    function onDebug(event: Event) {
      const detail = (event as CustomEvent<DebugEntry>).detail;
      setEntries((current) => [...current.slice(-7), detail]);
      setOpen(true);
    }
    window.addEventListener("propler-gtag-debug", onDebug);
    return () => window.removeEventListener("propler-gtag-debug", onDebug);
  }, []);

  if (!open) return null;
  return (
    <aside className="card" aria-label="Google tag debug">
      <p><strong>Google tag debug</strong></p>
      <p>This panel lists conversion events the page would send. It does not create a payment.</p>
      {entries.length === 0 ? <p>No conversion attempt yet. Grant advertising measurement, then save a waitlist sign-up.</p> : null}
      <ul>
        {entries.map((entry, index) => (
          <li key={`${entry.kind ?? "event"}-${index}`}>
            {entry.kind ?? "event"} · {entry.fire ? "fire" : "skip"} · {entry.reason ?? ""}
            {entry.event?.send_to ? ` · ${entry.event.send_to}` : ""}
            {entry.event?.transaction_id ? ` · ${entry.event.transaction_id}` : ""}
          </li>
        ))}
      </ul>
    </aside>
  );
}
