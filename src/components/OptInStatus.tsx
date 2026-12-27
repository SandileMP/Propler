"use client";

import { useSearchParams } from "next/navigation";

export function OptInStatus() {
  const params = useSearchParams();
  const status = params.get("optin");
  if (status === "saved") return <p className="ok">Your email and marketing consent were saved.</p>;
  if (status === "invalid") return <p className="error" role="alert">Enter a valid email address and tick the consent box.</p>;
  return null;
}
