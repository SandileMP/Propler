import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { productByCode } from "@/config/catalogue";
import { isPrelaunch } from "@/config/launch";
import { pricing, provisionalNote, shownZar } from "@/config/pricing";
import { absoluteUrl } from "@/config/origin";
import { FaqList } from "@/components/FaqList";
import { JsonLd } from "@/components/JsonLd";
import { DraftBanner, Placeholder } from "@/components/Placeholder";
import { homepage, homepageFaqs } from "@/content/homepage";
import { primaryCta } from "@/lib/cta";
import { ComingSoonNotice } from "@/components/ComingSoonNotice";
import { faqLd, organizationLd, websiteLd } from "@/lib/seo";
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
};

export default function HomePage() {
  const cta = primaryCta();
  const emailAvailable = productByCode("email")?.available && productByCode("domain")?.available;
  return (
    <div className="wrap">
      <JsonLd data={organizationLd()} />
      <JsonLd data={websiteLd()} />
      <JsonLd data={faqLd(homepageFaqs.map(({ q, a }) => ({ q, a })))} />
      <DraftBanner>Homepage copy is a draft for Sandile&apos;s approval. It is not approved for public launch.</DraftBanner>
      {isPrelaunch() ? <p className="note">Pre-launch: the public site is collecting a waitlist and is not taking payments.</p> : null}

      <section className="hero">
        <p className="kicker">Business setup</p>
        <H1>{homepage.hero.headline}</H1>
        <p className="lede">{homepage.hero.subheadline}</p>
        <p className="muted">Business setup in South Africa, from the first company filing through later compliance.</p>
        <p>{homepage.hero.positioning}</p>
        <p className="price">{shownZar(pricing.registration.totalZar)} once-off</p>
        {provisionalNote() ? <p className="note">{provisionalNote()}</p> : null}
        <ComingSoonNotice />
        <div className="actions">
          <a className="btn btn-primary" href={cta.href}>{cta.label}</a>
          <a className="btn btn-secondary" href="#start">See how it works</a>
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
        <p className="muted">Timing depends on whether the application is complete and on CIPC. We do not guarantee a CIPC approval time.</p>
        <p><a className="btn btn-primary" href={cta.href}>{isPrelaunch() ? "Join the waitlist" : "Start my registration"}</a></p>
        <ComingSoonNotice />
        <article className="card">
          <h3>{homepage.start.registrationTitle}</h3>
          <p>{homepage.start.registrationBody}</p>
          <a className="btn btn-primary" href={cta.href}>{cta.label}</a>
          <ComingSoonNotice />
        </article>
      </section>

      <section id="run">
        <H2>{homepage.run.heading}</H2>
        <p>{homepage.run.intro}</p>
        <div className="grid grid-2">
          <article className="card">
            <h3>{homepage.run.baseTitle}</h3>
            <p>{homepage.run.baseBody}</p>
            <a className="btn btn-secondary" href={isPrelaunch() ? "/waitlist" : "/compliance"}>{isPrelaunch() ? "Join the waitlist" : `Choose ${pricing.tiers.base.name}`}</a>
            <ComingSoonNotice />
          </article>
          <article className="card">
            <h3>{homepage.run.plusTitle}</h3>
            <p>{homepage.run.plusBody}</p>
            <a className="btn btn-secondary" href={isPrelaunch() ? "/waitlist" : "/compliance"}>{isPrelaunch() ? "Join the waitlist" : `Choose ${pricing.tiers.plus.name}`}</a>
            <ComingSoonNotice />
          </article>
          {emailAvailable ? (
            <article className="card">
              <h3>{homepage.run.emailTitle}</h3>
              <p>{homepage.run.emailBody}</p>
              <a className="btn btn-secondary" href="/business-email">Learn about business email</a>
            </article>
          ) : null}
        </div>
        <div id="existing" className="panel">
          <h3>{homepage.existing.heading}</h3>
          <p>{homepage.existing.body}</p>
          <a className="btn btn-secondary" href="/pricing">Compare compliance plans</a>
          <ComingSoonNotice />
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
        <form method="post" action="/api/credit-opt-in">
          <div className="field">
            <label htmlFor="credit-email">Email address</label>
            <input id="credit-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="check">
            <input id="credit-consent" name="consent" type="checkbox" value="yes" required />
            <label htmlFor="credit-consent">{homepage.grow.consent}</label>
          </div>
          <p className="hint">The box is unticked until you choose it. We store the consent wording with your address.</p>
          <button className="primary" type="submit">Send me free guides</button>
        </form>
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
        <Placeholder>{brand.accreditationPlaceholder}</Placeholder>
      </section>

      <section>
        <H2>{homepage.faqHeading}</H2>
        <FaqList items={[...homepageFaqs]} />
      </section>

      <section className="hero">
        <H2>{homepage.closing.heading}</H2>
        <p>{homepage.closing.body}</p>
        <div className="actions">
          <a className="btn btn-primary" href={cta.href}>{cta.label}</a>
          <a className="btn btn-secondary" href="/pricing">Compare pricing</a>
        </div>
        <ComingSoonNotice />
      </section>

      <nav aria-label="Site sections">
        <ul>
          <li><a href="/register-a-company">Register a company</a></li>
          <li><a href="/after-registering-a-company">After registering a company</a></li>
          <li><a href="/compliance">Business compliance</a></li>
          <li><a href="/business-email">Business email</a></li>
          <li><a href="/credit-score/good-credit-score">Credit score guide</a></li>
          <li><a href="/pricing">Pricing</a></li>
        </ul>
      </nav>
    </div>
  );
}
