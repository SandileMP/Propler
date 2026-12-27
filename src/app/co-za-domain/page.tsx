import { SeoArticle, seoMetadata } from "@/components/SeoArticle";
import { seoPage } from "@/content/seo-pages";

const page = seoPage("/co-za-domain")!;
export const metadata = seoMetadata(page);
export default function Page() {
  return <SeoArticle page={page} />;
}
