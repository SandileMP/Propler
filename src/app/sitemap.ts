import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/config/origin";
import { seoPages } from "@/content/seo-pages";

const extra = ["/", "/pricing", "/about", "/contact", "/editorial-policy", "/privacy", "/terms", "/refunds", "/paia", "/legal"];

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...extra, ...seoPages.map((page) => page.path)];
  return [...new Set(paths)].map((path) => ({
    url: absoluteUrl(path),
    lastModified: new Date("2026-12-27"),
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
