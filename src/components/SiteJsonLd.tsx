import { JsonLd } from "@/components/JsonLd";
import { siteGraphLd } from "@/lib/seo";

/** Shared Propler Organization and WebSite graph. */
export function SiteJsonLd() {
  return <JsonLd data={siteGraphLd()} />;
}
