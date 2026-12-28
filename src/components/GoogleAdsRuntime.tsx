"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { logGtagDebug } from "@/lib/ads-client";
import { consentModeUpdate, consentStorageKey, parseConsentChoice } from "@/lib/consent-choice";

export function GoogleAdsRuntime({ tagId }: { tagId: string }) {
  const pathname = usePathname();
  const search = useSearchParams();

  useEffect(() => {
    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
    if (!gtag) return;
    const choice = parseConsentChoice(window.localStorage.getItem(consentStorageKey));
    if (choice.decided) gtag("consent", "update", consentModeUpdate(choice));
  }, []);

  useEffect(() => {
    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
    if (!gtag) return;
    const query = search?.toString();
    const pagePath = `${pathname}${query ? `?${query}` : ""}`;
    logGtagDebug({ kind: "page_view", fire: true, reason: "ready", event: { send_to: tagId, transaction_id: pagePath } });
    gtag("event", "page_view", {
      page_path: pagePath,
      send_to: tagId,
    });
  }, [pathname, search, tagId]);

  return null;
}
