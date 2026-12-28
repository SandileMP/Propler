import { sanitizeAttribution } from "@/lib/attribution";

export function AttributionSummary({ row }: { row: Record<string, unknown> }) {
  const attribution = sanitizeAttribution(row);
  const parts = [
    attribution.utm_source && `source ${attribution.utm_source}`,
    attribution.utm_medium && `medium ${attribution.utm_medium}`,
    attribution.utm_campaign && `campaign ${attribution.utm_campaign}`,
    attribution.utm_content && `content ${attribution.utm_content}`,
    attribution.utm_term && `term ${attribution.utm_term}`,
    attribution.ref && `ref ${attribution.ref}`,
    attribution.landing_path && `landing ${attribution.landing_path}`,
    attribution.referrer && `referrer ${attribution.referrer}`,
    attribution.heard_about && `heard ${attribution.heard_about}${attribution.heard_about_other ? `: ${attribution.heard_about_other}` : ""}`,
    attribution.gclid && `gclid ${attribution.gclid}`,
    attribution.gbraid && `gbraid ${attribution.gbraid}`,
    attribution.wbraid && `wbraid ${attribution.wbraid}`,
    attribution.consent_state && `consent ${attribution.consent_state}`,
    attribution.captured_at && `captured ${attribution.captured_at}`,
  ].filter(Boolean);
  if (parts.length === 0) return <span> · no attribution</span>;
  return <span> · {parts.join(" · ")}</span>;
}
