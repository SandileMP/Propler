import { brand } from "./brand";

/**
 * Canonical origin for absolute URLs, sitemap, robots and llms.txt.
 * The host comes from brand.domain. Set SITE_ORIGIN when the live host differs.
 */
export function siteOrigin(): string {
  const fromEnv = process.env.SITE_ORIGIN?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  return `https://${brand.domain}`;
}

export function absoluteUrl(path: string): string {
  if (path.startsWith("http")) return path;
  return `${siteOrigin()}${path === "/" ? "/" : path}`;
}
