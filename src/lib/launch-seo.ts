import { readFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";
import { csdGuide, csdGuidePublished, editorial } from "@/config/editorial";
import { checkoutEnabled } from "@/config/launch";
import { pricing } from "@/config/pricing";
import { primaryCta } from "@/lib/cta";
import { siteGraphLd } from "@/lib/seo";

export type LaunchCrumb = { name: string; url: string };

export type LaunchSeoDoc = {
  path: string;
  title: string;
  description: string;
  h1: string;
  canonical: string;
  author: string;
  reviewer: string;
  datePublished: string;
  lastReviewed: string;
  breadcrumb: LaunchCrumb[];
  html: string;
  faqs: { q: string; a: string }[];
  jsonLd: Record<string, unknown>;
  draft: boolean;
  index: boolean;
};

const files: Record<string, string> = {
  "/register-a-company": "register-a-company.md",
  "/how-to-register-a-company": "how-to-register-a-company.md",
  "/cipc-annual-returns": "cipc-annual-returns.md",
  "/compliance": "compliance.md",
  "/after-registering-a-company": "after-registering-a-company.md",
  "/guides/csd-registration": "csd-registration.md",
  "/guides/b-bbee-affidavit": "b-bbee-affidavit.md",
  "/beneficial-ownership": "beneficial-ownership.md",
  "/company-registration-cost": "company-registration-cost.md",
  "/sars-company-registration": "sars-company-registration.md",
  "/business-email": "business-email.md",
  "/uif-coida-registration": "uif-coida-registration.md",
  "/vat-registration": "vat-registration.md",
  "/co-za-domain": "co-za-domain.md",
  "/credit-score/good-credit-score": "good-credit-score.md",
};

function field(front: string, key: string): string {
  const match = front.match(new RegExp(`^${key}:\\s*"([^"]*)"`, "m"));
  return match?.[1] ?? "";
}

function breadcrumbFrom(front: string): LaunchCrumb[] {
  const block = front.match(/^breadcrumb:\n((?:  - .*\n(?:    .*\n)*)+)/m)?.[1] ?? "";
  const crumbs: LaunchCrumb[] = [];
  for (const item of block.split(/^\s*- /m).slice(1)) {
    const name = item.match(/name:\s*"([^"]*)"/)?.[1];
    const url = item.match(/url:\s*"([^"]*)"/)?.[1];
    if (name && url) crumbs.push({ name, url });
  }
  return crumbs;
}

function zar(amount: number): string {
  return `R${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

/** Catalogue prices come from option C config. Official fees and the provisional launch-price label stay as written. */
function withLaunchPrices(text: string): string {
  const replacements: [RegExp, string][] = [
    [/R1,?490/g, zar(pricing.tiers.plus.annualZar)],
    [/R890/g, zar(pricing.tiers.base.annualZar)],
    [/R749/g, zar(pricing.registration.totalZar)],
    [/R699/g, zar(pricing.registration.unnamedTotalZar)],
    [/R574/g, zar(pricing.registration.serviceFeeNamedZar)],
    [/R179\/year/g, `${zar(pricing.email.domainAnnualZar)}/year`],
    [/R179 per user\/month/g, `${zar(pricing.email.perUserMonthlyZar)} per user/month`],
    [/R179 per user per month/g, `${zar(pricing.email.perUserMonthlyZar)} per user per month`],
  ];
  let next = text;
  for (const [pattern, value] of replacements) next = next.replace(pattern, value);
  if (pricing.email.domainAnnualZar === pricing.email.perUserMonthlyZar) {
    next = next.replace(/R179\b/g, zar(pricing.email.domainAnnualZar));
  }
  return next;
}

function faqsFrom(markdown: string): { q: string; a: string }[] {
  const start = markdown.search(/^## Frequently asked questions\s*$/m);
  if (start < 0) return [];
  const rest = markdown.slice(start).replace(/^## Frequently asked questions\s*/, "");
  const end = rest.search(/^## /m);
  const block = end >= 0 ? rest.slice(0, end) : rest;
  const faqs: { q: string; a: string }[] = [];
  for (const part of block.split(/^### /m).slice(1)) {
    const [question, ...answer] = part.split("\n");
    const text = answer.join("\n").replace(/Propler is not taking orders yet\.[\s\S]*$/, "").trim();
    if (question && text) faqs.push({ q: question.trim(), a: text.replace(/\s+/g, " ") });
  }
  return faqs;
}

function stripDisallowed(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripDisallowed);
  if (!value || typeof value !== "object") return value;
  const node = { ...(value as Record<string, unknown>) };
  if (!editorial.authorConfirmed) delete node.author;
  if (!editorial.reviewerConfirmed) delete node.reviewedBy;
  if (!editorial.publishedDateConfirmed) delete node.datePublished;
  delete node.offers;
  delete node.sameAs;
  for (const key of Object.keys(node)) node[key] = stripDisallowed(node[key]);
  return node;
}

function pageGraph(raw: string, faqs: { q: string; a: string }[]): Record<string, unknown> {
  const script = raw.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
  const parsed = script ? (JSON.parse(script[1]) as { "@graph"?: Record<string, unknown>[] }) : { "@graph": [] };
  const graph = ((stripDisallowed(parsed["@graph"] ?? []) as Record<string, unknown>[]) ?? []).map((node) => {
    const next = { ...node };
    if ((next["@type"] === "Article" || next["@type"] === "WebPage") && !next.publisher) {
      next.publisher = { "@id": "https://propler.co.za/#organization" };
    }
    if (next["@type"] !== "FAQPage") return next;
    return {
      ...next,
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    };
  });
  const shared = siteGraphLd()["@graph"] as Record<string, unknown>[];
  return { "@context": "https://schema.org", "@graph": [...shared, ...graph] };
}

function withCheckoutCopy(text: string): string {
  if (!checkoutEnabled()) return text;
  return text
    .replace(/Propler is not taking orders yet\. Join the waitlist to hear when registration opens\./g, "Checkout is open. Start company registration from this site.")
    .replace(/Join the waitlist for Propler company registration\. We only need your email address, and you can choose which service interests you\./g, "Start company registration from this site. An operator reviews each director's identity documents before filing.")
    .replace(/Join the waitlist for Propler Plus, at a provisional launch price of R1,490\/year\./g, "Propler Plus is available at a provisional launch price of R1,490/year.")
    .replace(/Join the waitlist for Propler's registration and compliance services\. We will let you know when they open\./g, "Start company registration or a compliance plan from this site.")
    .replace(/Join the waitlist and tell us whether you are interested in Propler Base or Propler Plus, or in free deadline reminders\./g, "Start with Propler Base or Propler Plus. Deadline reminders are part of those plans.")
    .replace(/Join the waitlist and mention VAT registration as your service of interest\./g, "Contact Propler if you need a separate VAT registration quote.")
    .replace(/Join the waitlist for Propler Base, at a provisional launch price of R890\/year\./g, "Propler Base is available at a provisional launch price of R890/year.")
    .replace(/Join the waitlist for a \.co\.za domain at a provisional launch price of R179\/year\./g, "A .co.za domain is available at a provisional launch price of R179/year.")
    .replace(/If you would like Propler to prepare and track your company registration, join the waitlist\./g, "Checkout is open if you want Propler to prepare and track your company registration.")
    .replace(/If you would also like to hear when Propler's company registration and compliance services open, you can join the waitlist separately\./g, "Checkout is open if you also want Propler to prepare company registration.")
    .replace(/Propler customers will receive/g, "Propler customers receive")
    .replace(/Join the waitlist for /g, "Start ")
    .replace(/provisional launch prices \(coming soon\)/g, "provisional launch prices")
    .replace(/is coming soon at a provisional launch price/g, "is available at a provisional launch price")
    .replace(/Once we open for orders, the process will be:/g, "The process is:")
    .replace(/ and join the waitlist\./g, ". Checkout is open.")
    .replace(/join the waitlist/g, "start registration")
    .replace(/\*\*Join the waitlist\*\*/g, "**Start registration**")
    .replace(/Join the waitlist/g, "Start registration")
    .replace(/coming soon/g, "available now")
    .replace(/Checkout opens soon\.?/g, "Checkout is open.");
}

export function launchSeo(path: string): LaunchSeoDoc | null {
  const file = files[path];
  if (!file) return null;
  const raw = withCheckoutCopy(withLaunchPrices(readFileSync(join(process.cwd(), "content/seo", file), "utf8")));
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return null;
  const front = match[1];
  const draft = path === csdGuide.path && csdGuide.draft;
  const cta = primaryCta();
  const sourceBody = match[2]
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")
    .replace(/^\[Home\]\(\/\) > .*$/m, "")
    .replace(/^# .*$/m, "")
    .replace(/^Written by .+ \| Reviewed by .+ \| Published: .+ \| Last reviewed: .+$/m, "")
    .replace(/^Written by \[AUTHOR\] \| Reviewed by \[REVIEWER\] \| Last reviewed: .*$/m, "")
    .replace(/\*\*Join the waitlist\*\*/g, `[${cta.label}](${cta.href})`)
    .trim();
  const faqs = faqsFrom(sourceBody);
  const rendered = marked.parse(sourceBody, { async: false }) as string;
  const html = checkoutEnabled()
    ? rendered.replace(
      new RegExp(`<a href="${cta.href}">${cta.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</a>`, "g"),
      `<a class="btn btn-primary" href="${cta.href}">${cta.label}</a>`,
    )
    : rendered.replace(
      /<a href="\/waitlist">Join the waitlist<\/a>/g,
      '<a class="btn btn-primary" href="/waitlist">Join the waitlist</a>',
    );
  return {
    path,
    title: field(front, "title"),
    description: withCheckoutCopy(field(front, "meta_description")),
    h1: field(front, "h1"),
    canonical: field(front, "canonical"),
    author: field(front, "author") || editorial.author,
    reviewer: field(front, "reviewer") || editorial.reviewer,
    datePublished: field(front, "date_published") || editorial.publishedDate,
    lastReviewed: field(front, "last_reviewed"),
    breadcrumb: breadcrumbFrom(front),
    html,
    faqs,
    jsonLd: pageGraph(raw, faqs),
    draft,
    index: path !== csdGuide.path || csdGuidePublished(),
  };
}

export function launchSeoPaths(): string[] {
  return Object.keys(files).filter((path) => path !== csdGuide.path || csdGuidePublished());
}

export function formatReviewed(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}
