"use client";

import { useEffect, useState } from "react";
import { emptyAttribution, heardAboutOptions, type Attribution } from "@/lib/attribution";
import { captureFirstTouch } from "@/lib/attribution-client";

export function AttributionFields({ askHeardAbout = false }: { askHeardAbout?: boolean }) {
  const [attribution, setAttribution] = useState<Attribution>(emptyAttribution());
  const [heardAbout, setHeardAbout] = useState("");

  useEffect(() => {
    setAttribution(captureFirstTouch());
  }, []);

  return (
    <>
      <input type="hidden" name="utm_source" value={attribution.utm_source} />
      <input type="hidden" name="utm_medium" value={attribution.utm_medium} />
      <input type="hidden" name="utm_campaign" value={attribution.utm_campaign} />
      <input type="hidden" name="utm_content" value={attribution.utm_content} />
      <input type="hidden" name="utm_term" value={attribution.utm_term} />
      <input type="hidden" name="ref" value={attribution.ref} />
      <input type="hidden" name="referrer" value={attribution.referrer} />
      <input type="hidden" name="landing_path" value={attribution.landing_path} />
      <input type="hidden" name="captured_at" value={attribution.captured_at} />
      <input type="hidden" name="gclid" value={attribution.gclid} />
      <input type="hidden" name="gbraid" value={attribution.gbraid} />
      <input type="hidden" name="wbraid" value={attribution.wbraid} />
      <input type="hidden" name="click_at" value={attribution.click_at} />
      <input type="hidden" name="consent_state" value={attribution.consent_state} />
      {askHeardAbout ? (
        <>
          <div className="field">
            <label htmlFor="heard_about">How did you hear about us?</label>
            <select id="heard_about" name="heard_about" value={heardAbout} onChange={(event) => setHeardAbout(event.target.value)}>
              <option value="">Optional</option>
              {heardAboutOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          {heardAbout === "other" ? (
            <div className="field">
              <label htmlFor="heard_about_other">Please tell us where</label>
              <input id="heard_about_other" name="heard_about_other" type="text" maxLength={100} />
            </div>
          ) : null}
        </>
      ) : null}
    </>
  );
}
