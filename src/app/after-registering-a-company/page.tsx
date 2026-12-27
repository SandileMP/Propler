import { SeoArticle, seoMetadata } from "@/components/SeoArticle";
import { seoPage } from "@/content/seo-pages";
const page = seoPage("/after-registering-a-company")!;
export const metadata = seoMetadata(page);
export default function Page() { return <SeoArticle page={page} />; }
