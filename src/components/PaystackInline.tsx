"use client";

import { useState } from "react";

declare global {
  interface Window {
    PaystackPop?: new () => {
      resumeTransaction: (accessCode: string, callbacks?: { onSuccess?: (tx: { reference: string }) => void; onCancel?: () => void }) => void;
    };
  }
}

export function PaystackInline({ accessCode, callbackPath }: { accessCode: string; callbackPath: string }) {
  const [error, setError] = useState("");

  async function openCheckout() {
    setError("");
    try {
      await loadInline();
      const Popup = window.PaystackPop;
      if (!Popup) throw new Error("Paystack checkout did not load.");
      const popup = new Popup();
      popup.resumeTransaction(accessCode, {
        onSuccess: (tx) => {
          window.location.href = `${callbackPath}?reference=${encodeURIComponent(tx.reference)}`;
        },
        onCancel: () => setError("Checkout was closed before payment."),
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Paystack checkout did not load.");
    }
  }

  return (
    <div>
      <button className="primary" type="button" onClick={() => void openCheckout()}>Pay in this page</button>
      {error ? <p className="note">{error}</p> : null}
    </div>
  );
}

function loadInline(): Promise<void> {
  if (window.PaystackPop) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-paystack-inline]");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Paystack checkout did not load.")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v2/inline.js";
    script.async = true;
    script.dataset.paystackInline = "yes";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Paystack checkout did not load."));
    document.body.appendChild(script);
  });
}
