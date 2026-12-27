import type { MetadataRoute } from "next";
import { launchSeoPaths } from "@/lib/launch-seo";

export const dynamic = "force-static";

const launchPages = [
  "/",
  "/register-a-company",
  "/how-to-register-a-company",
  "/cipc-annual-returns",
  "/compliance",
  "/after-registering-a-company",
  "/guides/csd-registration",
  "/guides/b-bbee-affidavit",
  "/beneficial-ownership",
  "/company-registration-cost",
  "/sars-company-registration",
  "/business-email",
  "/uif-coida-registration",
  "/vat-registration",
  "/co-za-domain",
  "/credit-score/good-credit-score",
  "/pricing",
  "/waitlist",
  "/contact",
  "/privacy",
  "/terms",
  "/refunds",
  "/paia",
  "/ecta",
  ...launchSeoPaths(),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...new Set(launchPages)].map((path) => ({
    url: path === "/" ? "https://propler.co.za/" : `https://propler.co.za${path}`,
    lastModified: new Date("2026-12-27"),
  }));
}
