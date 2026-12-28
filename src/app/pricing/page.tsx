import { checkoutEnabled, isPrelaunch } from "@/config/launch";
import { emailPriceLabel, pricing, provisionalNote, shownZar } from "@/config/pricing";
import { pageMetadata } from "@/lib/page-meta";
import { primaryCta } from "@/lib/cta";
import { FaqList } from "@/components/FaqList";
import { FeeBreakdown } from "@/components/FeeBreakdown";
import { JsonLd } from "@/components/JsonLd";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { ComingSoonNotice } from "@/components/ComingSoonNotice";
import { homepageFaqs } from "@/content/homepage";
import { breadcrumbLd, offerCatalogLd } from "@/lib/seo";
import { H1, H2 } from "@/components/Heading";

export const metadata = pageMetadata({
  title: "Company registration packages",
  description: `Registration ${shownZar(pricing.registration.totalZar)}, ${pricing.tiers.base.name} ${shownZar(pricing.tiers.base.annualZar, "/year")}, ${pricing.tiers.plus.name} ${shownZar(pricing.tiers.plus.annualZar, "/year")}, and ${emailPriceLabel()}.`,
  path: "/pricing",
});

export default function PricingPage() {
  const cta = primaryCta();
  return (
    <div className="wrap">
      <SiteJsonLd />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Pricing", path: "/pricing" }])} />
      {offerCatalogLd() ? <JsonLd data={offerCatalogLd()} /> : null}
      <H1>Simple pricing for starting and running your company</H1>
      {checkoutEnabled() ? <p>Launch pricing. Public checkout is open.</p> : <p>Propler is launching soon. Public checkout is closed.</p>}
      <ComingSoonNotice />
      {provisionalNote() ? <p className="note">{provisionalNote()}</p> : null}
      <p className="note">Launch pricing includes registration at R749 with the initial beneficial ownership filing, Base at R890/year, Plus at R1,490/year, a domain at R179/year and email at R179 per user per month.{checkoutEnabled() ? "" : " Checkout opens soon."}</p>
      <div className="grid grid-3">
        <article className="card">
          <H2>Registration</H2>
          <p className="price">{shownZar(pricing.registration.totalZar)} once-off</p>
          <p>Includes the CIPC fee and the first beneficial ownership filing.</p>
          <a className="btn btn-primary" href={cta.href}>{cta.label}</a>
          <ComingSoonNotice />
        </article>
        <article className="card">
          <H2>{pricing.tiers.base.name}</H2>
          <p className="price">{shownZar(pricing.tiers.base.annualZar, " per year")}</p>
          <p>{pricing.tiers.base.summary}</p>
          <a className="btn btn-secondary" href={isPrelaunch() ? cta.href : "/compliance"}>{isPrelaunch() ? cta.label : "See compliance"}</a>
          <ComingSoonNotice />
        </article>
        <article className="card">
          <H2>{pricing.tiers.plus.name}</H2>
          <p className="price">{shownZar(pricing.tiers.plus.annualZar, " per year")}</p>
          <p>{pricing.tiers.plus.summary}</p>
          <a className="btn btn-secondary" href={isPrelaunch() ? cta.href : "/compliance"}>{isPrelaunch() ? cta.label : "See compliance"}</a>
          <ComingSoonNotice />
        </article>
      </div>
      <article className="card">
        <H2>Domain and business email</H2>
        <p className="price">{shownZar(pricing.email.domainAnnualZar, " per year")} for the domain</p>
        <p className="price">{shownZar(pricing.email.perUserMonthlyZar, " per user per month")} for email</p>
        <ComingSoonNotice />
        <a className="btn btn-secondary" href="/business-email">Business email</a>
      </article>
      <FeeBreakdown withName />
      <H2>Without a reserved name</H2>
      <FeeBreakdown withName={false} />
      <H2>Existing companies</H2>
      <p>Base or Plus can be offered on its own to a company that is already registered.</p>
      <H2>Payment and refunds</H2>
      <p>{checkoutEnabled() ? "Payment is taken through Paystack. An operator reviews identity documents before filing." : "Checkout opens soon. No payment is taken on this website."} <a href="/refunds">Read the refund and cancellation policy</a>.</p>
      <H2>Pricing questions</H2>
      <FaqList items={homepageFaqs.filter((item) => /cost|compliance|CIPC for less|VAT|email|CSD/i.test(item.q))} />
      <p><a href="/credit-score/good-credit-score">Free credit score guide</a></p>
    </div>
  );
}
