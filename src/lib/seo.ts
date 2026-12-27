import { brand } from "@/config/brand";
import { checkoutEnabled } from "@/config/launch";
import { siteOrigin, absoluteUrl } from "@/config/origin";
import { pricing } from "@/config/pricing";

/** Offer schema stays off until FIC registration and live checkout. */
export function offersAllowed(): boolean {
  return checkoutEnabled() && !pricing.pricesProvisional;
}

export function organizationLd() {
  const origin = siteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${origin}/#organization`,
    name: brand.name,
    legalName: brand.legalName,
    alternateName: `${brand.name} South Africa`,
    url: `${origin}/`,
    logo: absoluteUrl(brand.logoPath),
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
      email: brand.supportEmail,
      areaServed: "ZA",
      availableLanguage: "en",
    },
  };
}

export function websiteLd() {
  const origin = siteOrigin();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brand.name,
    alternateName: `${brand.name} South Africa`,
    url: `${origin}/`,
    inLanguage: "en-ZA",
    publisher: { "@id": `${origin}/#organization` },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function serviceLd(input: {
  name: string;
  description: string;
  path: string;
  priceZar?: number;
  unit?: string;
}) {
  const offer =
    input.priceZar === undefined || !offersAllowed()
      ? undefined
      : {
          "@type": "Offer",
          priceCurrency: "ZAR",
          price: input.priceZar,
          availability: "https://schema.org/OnlineOnly",
          description: input.unit ?? "Company registration and compliance",
        };
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: input.name,
    description: input.description,
    provider: { "@type": "Organization", name: brand.name },
    areaServed: "ZA",
    url: input.path,
    offers: offer,
  };
}

export function faqLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
}

export function offerCatalogLd() {
  if (!offersAllowed()) return null;
  const offers = [
      {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: "Company registration" },
        priceCurrency: "ZAR",
        price: pricing.registration.totalZar,
      },
      {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: pricing.tiers.base.name },
        priceCurrency: "ZAR",
        price: pricing.tiers.base.annualZar,
      },
      {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: pricing.tiers.plus.name },
        priceCurrency: "ZAR",
        price: pricing.tiers.plus.annualZar,
      },
      {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: ".co.za domain" },
        priceCurrency: "ZAR",
        price: pricing.email.domainAnnualZar,
      },
      {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: "Business email" },
        priceCurrency: "ZAR",
        price: pricing.email.perUserMonthlyZar,
      },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    name: `${brand.name} pricing`,
    itemListElement: offers,
  };
}
