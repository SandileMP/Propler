"use client";

import { useEffect } from "react";

/** Client error capture stays off unless NEXT_PUBLIC_ERROR_CAPTURE=1. */
export function ClientErrors() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_ERROR_CAPTURE !== "1") return;
    const send = (message: string) => {
      void fetch("/api/client-errors", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: message.slice(0, 300) }),
      }).catch(() => undefined);
    };
    const onError = (event: ErrorEvent) => send(event.message || "client error");
    const onReject = () => send("unhandled rejection");
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onReject);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onReject);
    };
  }, []);
  return null;
}
