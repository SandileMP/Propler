import { brand } from "@/config/brand";
import { isPrelaunch } from "@/config/launch";
import { ComingSoonNotice } from "@/components/ComingSoonNotice";
import { offersAllowed } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { DraftBanner, Placeholder } from "@/components/Placeholder";
import type { SeoPage } from "@/content/seo-pages";
import { childPages } from "@/content/seo-pages";
import { primaryCta } from "@/lib/cta";
import { absoluteUrl, siteOrigin } from "@/config/origin";
import { H1, H2 } from "@/components/Heading";
import { launchSeo } from "@/lib/launch-seo";

function graph(page: SeoPage) {
  const origin = siteOrigin();
  const orgId = `${origin}/#organization`;
  const nodes: Record<string, unknown>[] = [
    {
      "@type": "Organization",
      "@id": orgId,
      name: brand.name,
      legalName: brand.legalName,
      alternateName: `${brand.name} South Africa`,
      url: `${origin}/`,
      logo: `${origin}/logo.svg`,
      description: brand.tagline,
      vatID: brand.vatNumber,
      identifier: {
        "@type": "PropertyValue",
        name: "Company registration number",
        value: brand.registrationNumber,
      },
      areaServed: { "@type": "Country", name: "South Africa" },
      address: {
        "@type": "PostalAddress",
        streetAddress: brand.streetAddress,
        addressLocality: brand.addressLocality,
        postalCode: brand.postalCode,
        addressCountry: brand.addressCountry,
      },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        telephone: brand.phoneE164,
        areaServed: "ZA",
        availableLanguage: "en",
      },
    },
  ];
  if (page.kind === "service" || page.priceZar) {
    nodes.push({
      "@type": "Service",
      "@id": `${absoluteUrl(page.path)}#service`,
      name: page.h1,
      description: page.description,
      serviceType: page.primaryKeyword,
      provider: { "@id": orgId },
      areaServed: { "@type": "Country", name: "South Africa" },
      url: absoluteUrl(page.path),
      offers: page.priceZar && offersAllowed()
        ? {
            "@type": "Offer",
            price: String(page.priceZar),
            priceCurrency: "ZAR",
            url: absoluteUrl("/pricing"),
            availability: "https://schema.org/OnlineOnly",
            ...(page.recurring
              ? {
                  priceSpecification: {
                    "@type": "UnitPriceSpecification",
                    price: String(page.priceZar),
                    priceCurrency: "ZAR",
                    referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: page.recurring },
                  },
                }
              : {}),
          }
        : undefined,
    });
  }
  const person = {
    "@type": "Person",
    name: "Sandile Phensulo",
  };
  if (page.kind === "guide" || page.kind === "service") {
    nodes.push({
      "@type": page.kind === "guide" ? "Article" : "WebPage",
      headline: page.h1,
      name: page.h1,
      description: page.description,
      inLanguage: "en-ZA",
      datePublished: "2026-12-27",
      dateModified: "2026-12-27",
      author: person,
      reviewedBy: person,
      publisher: { "@id": orgId },
      mainEntityOfPage: absoluteUrl(page.path),
      ...(page.kind === "guide" ? { citation: page.sources.map((source) => source.href) } : {}),
    });
  }
  const crumbs = [{ name: "Home", path: "/" }];
  if (page.hub && page.hubLabel) crumbs.push({ name: page.hubLabel, path: page.hub });
  if (page.path !== "/") crumbs.push({ name: page.h1, path: page.path });
  if (crumbs.length > 1) {
    nodes.push({
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: absoluteUrl(crumb.path),
      })),
    });
  }
  if (page.faqs.length > 0) {
    nodes.push({
      "@type": "FAQPage",
      mainEntity: page.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": nodes };
}

export function SeoArticle({ page }: { page: SeoPage }) {
  const launch = launchSeo(page.path);
  if (launch) return <LaunchArticle page={page} launch={launch} />;
  const cta = primaryCta();
  const children = childPages(page.path).filter((child) => child.path !== "/guides/csd-registration");
  return (
    <article className="wrap">
      <JsonLd data={graph(page)} />
      <nav className="crumbs" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          {page.hub ? <li><a href={page.hub}>{page.hubLabel}</a></li> : null}
          <li aria-current="page">{page.h1}</li>
        </ol>
      </nav>
      <H1>{page.h1}</H1>
      {page.draft ? <DraftBanner>Draft copy. Unconfirmed facts are marked in the text.</DraftBanner> : null}
      {page.path.startsWith("/credit-score") ? (
        <p className="note">This article is general information only. It is not credit, financial or legal advice. {brand.name} does not provide loans, make credit decisions, repair credit or provide debt counselling.</p>
      ) : null}
      <p className="lede">{page.opening}</p>
      <p className="small">Author: {brand.name}. Published 27 December 2026. Last substantive review 27 December 2026. Tax and legal pages still need a named reviewer.</p>
      {page.priceZar || page.facts.some(([, value]) => /R\d/.test(value)) ? <ComingSoonNotice /> : null}
      <table>
        <caption>Key facts</caption>
        <tbody>
          {page.facts.map(([label, value]) => (
            <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>
          ))}
        </tbody>
      </table>
      {page.sections.map((section) => (
        <section key={section.heading}>
          <H2>{section.heading}</H2>
          <p>{section.body}</p>
        </section>
      ))}
      {children.length > 0 ? (
        <section>
          <H2>Guides in this section</H2>
          <ul>
            {children.map((child) => (
              <li key={child.path}><a href={child.path}>{child.h1}</a></li>
            ))}
          </ul>
        </section>
      ) : null}
      <p>{brand.name} is a private service and is not affiliated with CIPC, BizPortal, SARS or National Treasury.</p>
      <Placeholder>{brand.accreditationPlaceholder}</Placeholder>
      <p><a className="btn btn-primary" href={cta.href}>{cta.label}</a></p>
      <ComingSoonNotice />
      {isPrelaunch() ? <p className="muted">Pre-launch: this button joins the waitlist. Public checkout is closed.</p> : null}
      <H2>Questions</H2>
      {page.faqs.map((faq) => (
        <details key={faq.q} className="card">
          <summary>{faq.q}</summary>
          <p>{faq.a}</p>
        </details>
      ))}
      <H2>Official sources</H2>
      <ul>
        {page.sources.map((source) => (
          <li key={source.href}><a href={source.href}>{source.label}</a></li>
        ))}
      </ul>
      <H2>Related pages</H2>
      <ul>
        {page.related.map((link) => (
          <li key={link.href}><a href={link.href}>{link.label}</a></li>
        ))}
      </ul>
    </article>
  );
}

function LaunchArticle({ page, launch }: { page: SeoPage; launch: NonNullable<ReturnType<typeof launchSeo>> }) {
  const cta = primaryCta();
  const graphData = graph({ ...page, h1: launch.h1, faqs: launch.faqs });
  return (
    <article className="wrap">
      <JsonLd data={graphData} />
      <nav className="crumbs" aria-label="Breadcrumb">
        <ol>
          <li><a href="/">Home</a></li>
          {page.hub ? <li><a href={page.hub}>{page.hubLabel}</a></li> : null}
          <li aria-current="page">{launch.h1}</li>
        </ol>
      </nav>
      <H1>{launch.h1}</H1>
      <p className="small">Written by Sandile Phensulo. Reviewed by Sandile Phensulo. Last reviewed: 27 December 2026.</p>
      {page.path.startsWith("/credit-score") ? (
        <p className="note">This article is general information only. It is not credit, financial or legal advice. {brand.name} is not a credit provider or a credit bureau. {brand.name} does not provide loans, make credit decisions, repair credit or provide debt counselling.</p>
      ) : null}
      <div className="seo-body" dangerouslySetInnerHTML={{ __html: launch.html }} />
      <p><a className="btn btn-primary" href={cta.href}>{cta.label}</a></p>
      <ComingSoonNotice />
    </article>
  );
}

export function seoMetadata(page: SeoPage) {
  const launch = launchSeo(page.path);
  const url = launch?.canonical || absoluteUrl(page.path);
  const title = launch?.title || `${page.title} | ${brand.name}`;
  const description = launch?.description || page.description;
  const index = true;
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: { "en-ZA": url, "x-default": url },
    },
    robots: { index, follow: true, "max-snippet": -1, "max-image-preview": "large" as const },
    openGraph: {
      title,
      description,
      url,
      siteName: brand.name,
      type: "website" as const,
      locale: "en_ZA",
    },
  };
}
