import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { productByCode } from "@/config/catalogue";
import { pricing } from "@/config/pricing";
import { absoluteUrl } from "@/config/origin";
import { FaqList } from "@/components/FaqList";
import { JsonLd } from "@/components/JsonLd";
import { homepage, homepageFaqs } from "@/content/homepage";
import { ComingSoonNotice } from "@/components/ComingSoonNotice";
import { WaitlistForm } from "@/components/WaitlistForm";
import { faqLd, siteGraphLd } from "@/lib/seo";
import { H1, H2 } from "@/components/Heading";

export const metadata: Metadata = {
  title: { absolute: homepage.seoTitle },
  description: homepage.seoDescription,
  alternates: { canonical: absoluteUrl("/") },
  openGraph: {
    title: homepage.seoTitle,
    description: homepage.seoDescription,
    url: absoluteUrl("/"),
    siteName: brand.name,
    locale: "en_ZA",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: homepage.seoTitle,
    description: homepage.seoDescription,
  },
};

export default function HomePage() {
  const emailAvailable = productByCode("email")?.available && productByCode("domain")?.available;
  return (
    <div className="wrap">
      <JsonLd data={siteGraphLd()} />
      <JsonLd data={faqLd(homepageFaqs.map(({ q, a }) => ({ q, a })))} />
      <p className="note">Propler is launching soon. This site is a waitlist and content site, and it is not taking payments.</p>

      <section className="hero">
        <p className="kicker">Business setup</p>
        <H1>{homepage.hero.headline}</H1>
        <p className="lede">{homepage.hero.subheadline}</p>
        <p>{homepage.hero.positioning}</p>
        <p className="price">Launch pricing: R{pricing.registration.totalZar} once-off</p>
        <p className="note">Checkout opens soon.</p>
        <ComingSoonNotice />
        <div className="actions">
          <a className="btn btn-primary" href="/waitlist">Join the waitlist</a>
          <a className="btn btn-secondary" href="#start">See how Propler works</a>
        </div>
        <p className="muted">{homepage.hero.microcopy}</p>
        <p className="muted">{homepage.hero.journey}</p>
      </section>

      <section id="start">
        <H2>{homepage.start.heading}</H2>
        <p>{homepage.start.intro}</p>
        <ol className="grid grid-2">
          {homepage.start.steps.map((step) => (
            <li key={step.title} className="card">
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
        <p className="muted">Timing depends on whether the application is complete and on CIPC. We do not guarantee a CIPC approval time. Any timing we mention is a target only.</p>
        <p><a className="btn btn-primary" href="/waitlist">Join the waitlist</a></p>
        <article className="card">
          <h3>{homepage.start.registrationTitle}</h3>
          <p>{homepage.start.registrationBody}</p>
          <a className="btn btn-primary" href="/waitlist">Join the waitlist</a>
        </article>
      </section>

      <section id="run">
        <H2>{homepage.run.heading}</H2>
        <p>{homepage.run.intro}</p>
        <div className="grid grid-2">
          <article className="card">
            <h3>{homepage.run.baseTitle}</h3>
            <p>{homepage.run.baseBody}</p>
            <a className="btn btn-secondary" href="/waitlist">Join the waitlist</a>
          </article>
          <article className="card">
            <h3>{homepage.run.plusTitle}</h3>
            <p>{homepage.run.plusBody}</p>
            <a className="btn btn-secondary" href="/waitlist">Join the waitlist</a>
          </article>
          {emailAvailable ? (
            <article className="card">
              <h3>{homepage.run.emailTitle}</h3>
              <p>{homepage.run.emailBody}</p>
              <a className="btn btn-secondary" href="/waitlist">Join the waitlist for business email</a>
            </article>
          ) : null}
        </div>
        <div id="existing" className="panel">
          <h3>{homepage.existing.heading}</h3>
          <p>{homepage.existing.body}</p>
          <a className="btn btn-secondary" href="/waitlist">Join the waitlist with my company</a>
        </div>
      </section>

      <section id="grow">
        <H2>{homepage.grow.heading}</H2>
        <p>{homepage.grow.intro}</p>
        <h3>{homepage.grow.tenderHeading}</h3>
        <p>{homepage.grow.tenderBody}</p>
        <p><a href="/guides/csd-registration">Read the tender preparation guide</a></p>
        <h3>{homepage.grow.creditHeading}</h3>
        <p>{homepage.grow.creditBody}</p>
        <p><a className="btn btn-secondary" href="/credit-score/good-credit-score">Read the free credit score guide</a></p>
        <h3>{homepage.grow.optInHeading}</h3>
        <p>{homepage.grow.optInBody}</p>
        <p><a className="btn btn-secondary" href="/waitlist">Join the waitlist</a></p>
        <p className="muted">{homepage.grow.disclosure}</p>
      </section>

      <section>
        <H2>{homepage.trust.heading}</H2>
        <ul>
          {homepage.trust.points.map(([title, body]) => (
            <li key={title}><strong>{title}</strong> {body}</li>
          ))}
        </ul>
        <p>{homepage.trust.independence}</p>
      </section>

      <section id="waitlist">
        <H2>{homepage.waitlist.heading}</H2>
        <p>{homepage.waitlist.body}</p>
        <WaitlistForm />
      </section>

      <section>
        <H2>{homepage.faqHeading}</H2>
        <FaqList items={[...homepageFaqs]} />
      </section>

      <section className="hero">
        <H2>{homepage.closing.heading}</H2>
        <p>{homepage.closing.body}</p>
        <div className="actions">
          <a className="btn btn-primary" href="/waitlist">Join the Propler waitlist</a>
          <a className="btn btn-secondary" href="/pricing">Compare Propler plans</a>
        </div>
      </section>

      <nav aria-label="Site sections">
        <ul>
          <li><a href="/register-a-company">Register a company</a></li>
          <li><a href="/after-registering-a-company">After registering a company</a></li>
          <li><a href="/compliance">Business compliance</a></li>
          <li><a href="/business-email">Business email</a></li>
          <li><a href="/guides/csd-registration">CSD registration</a></li>
          <li><a href="/credit-score/good-credit-score">Credit score guide</a></li>
          <li><a href="/pricing">Pricing</a></li>
        </ul>
      </nav>
    </div>
  );
}
