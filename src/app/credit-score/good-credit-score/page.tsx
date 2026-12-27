import { Suspense } from "react";
import { SeoArticle, seoMetadata } from "@/components/SeoArticle";
import { OptInStatus } from "@/components/OptInStatus";
import { homepage } from "@/content/homepage";
import { seoPage } from "@/content/seo-pages";

const page = seoPage("/credit-score/good-credit-score")!;
export const metadata = seoMetadata(page);

export default function Page() {
  return (
    <>
      <SeoArticle page={page} />
      <div className="wrap">
        <Suspense fallback={null}>
          <OptInStatus />
        </Suspense>
        <aside className="affiliate">
          <h2>Affiliate placeholder</h2>
          <p className="draft">[PLACEHOLDER: no affiliate programme is confirmed. Disclose any future commission next to the link.]</p>
        </aside>
        <h2>{homepage.grow.optInHeading}</h2>
        <form method="post" action="/api/credit-opt-in">
          <div className="field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" required /></div>
          <div className="check">
            <input id="consent" name="consent" type="checkbox" value="yes" required />
            <label htmlFor="consent">{homepage.grow.consent}</label>
          </div>
          <button className="primary" type="submit">Send me free guides</button>
        </form>
        <p className="muted">{homepage.grow.disclosure}</p>
      </div>
    </>
  );
}
