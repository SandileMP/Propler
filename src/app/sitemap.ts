import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/config/origin";
import { launchSeoPaths } from "@/lib/launch-seo";

const launchPages = [
  "/",
  "/pricing",
  "/waitlist",
  "/contact",
  "/privacy",
  "/terms",
  "/paia",
  ...launchSeoPaths(),
];

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [...new Set(launchPages)].map((path) => ({
    url: path === "/" ? absoluteUrl("/") : `${absoluteUrl(path)}/`,
    lastModified: new Date("2026-12-27"),
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
