import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";

/** Shared title, canonical, Open Graph and Twitter tags for a public page. */
export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
}): Metadata {
  const url = absoluteUrl(input.path);
  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      siteName: brand.name,
      locale: "en_ZA",
      type: "website",
    },
    twitter: {
      card: "summary",
      title: input.title,
      description: input.description,
    },
  };
}
