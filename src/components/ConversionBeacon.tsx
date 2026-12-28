"use client";

import { useEffect } from "react";
import { fireAdsConversion } from "@/lib/ads-client";

export function ConversionBeacon({
  kind,
  transactionId,
  value,
  currency,
  email,
  phone,
}: {
  kind: "payment" | "registration_start" | "signup";
  transactionId: string;
  value?: number;
  currency?: string;
  email?: string;
  phone?: string;
}) {
  useEffect(() => {
    fireAdsConversion(kind, transactionId, { value, currency, email, phone });
  }, [kind, transactionId, value, currency, email, phone]);
  return null;
}
