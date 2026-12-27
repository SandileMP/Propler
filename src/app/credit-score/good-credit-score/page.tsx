import { SeoArticle, seoMetadata } from "@/components/SeoArticle";
import { homepage } from "@/content/homepage";
import { seoPage } from "@/content/seo-pages";

const page = seoPage("/credit-score/good-credit-score")!;
export const metadata = seoMetadata(page);

export default function Page() {
  return (
    <>
      <SeoArticle page={page} />
      <div className="wrap">
        <p>No paid affiliate links are published on this page.</p>
        <p>{homepage.grow.disclosure}</p>
        <p><a className="btn btn-secondary" href="/waitlist">Join the waitlist</a></p>
      </div>
    </>
  );
}
