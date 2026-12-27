import { SeoArticle, seoMetadata } from "@/components/SeoArticle";
import { seoPage } from "@/content/seo-pages";

const page = seoPage("/guides/csd-registration")!;
export const metadata = seoMetadata(page);
export default function Page() {
  return <SeoArticle page={page} />;
}
