import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/config/origin";

const agents = ["*", "Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Perplexity-User", "Claude-SearchBot", "Google-Extended", "GPTBot", "ClaudeBot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: agents.map((userAgent) => ({
      userAgent,
      allow: "/",
      disallow: ["/api/", "/search"],
    })),
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
