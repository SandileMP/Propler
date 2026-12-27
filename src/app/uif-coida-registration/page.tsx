import { SeoArticle, seoMetadata } from "@/components/SeoArticle";
import { seoPage } from "@/content/seo-pages";

const page = seoPage("/uif-coida-registration")!;
export const metadata = seoMetadata(page);
export default function Page() {
  return <SeoArticle page={page} />;
}
