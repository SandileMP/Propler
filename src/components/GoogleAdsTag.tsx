import { Suspense } from "react";
import { googleAdsBootScript, googleAdsEnabled, googleAdsScriptSrc, googleAdsTagId } from "@/config/ads";
import { consentModeDefault } from "@/lib/consent-choice";
import { GoogleAdsRuntime } from "@/components/GoogleAdsRuntime";

export function GoogleAdsTag() {
  if (!googleAdsEnabled()) return null;
  const tagId = googleAdsTagId();
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: googleAdsBootScript(consentModeDefault),
        }}
      />
      <script async src={googleAdsScriptSrc()} />
      <script
        dangerouslySetInnerHTML={{
          __html: `gtag('js', new Date());gtag('config', ${JSON.stringify(tagId)});`,
        }}
      />
      <Suspense fallback={null}>
        <GoogleAdsRuntime tagId={tagId} />
      </Suspense>
    </>
  );
}
