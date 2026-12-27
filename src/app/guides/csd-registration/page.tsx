import { notFound } from "next/navigation";
import { SeoArticle, seoMetadata } from "@/components/SeoArticle";
import { csdGuide } from "@/config/editorial";
import { seoPage } from "@/content/seo-pages";

const page = seoPage("/guides/csd-registration")!;

export const metadata = {
  ...seoMetadata(page),
  robots: { index: false, follow: false },
};

export default function Page() {
  if (csdGuide.draft && process.env.NODE_ENV === "production") notFound();
  return <SeoArticle page={page} />;
}
