import { readFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";
import { csdGuide, csdGuidePublished, editorial } from "@/config/editorial";
import { pricing } from "@/config/pricing";
import { siteGraphLd } from "@/lib/seo";

export type LaunchCrumb = { name: string; url: string };

export type LaunchSeoDoc = {
  path: string;
  title: string;
  description: string;
  h1: string;
  canonical: string;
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

/** Catalogue prices come from option C config. Official fees in the copy stay as written. */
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
  return next
    .replace(/at a provisional launch price of/gi, "at launch pricing of")
    .replace(/a provisional launch price of/gi, "launch pricing of")
    .replace(/provisional launch prices/gi, "launch pricing")
    .replace(/provisional launch price/gi, "launch pricing");
}

function withoutDraftLinks(markdown: string): string {
  if (csdGuidePublished()) return markdown;
  return markdown
    .replace(/\s*See our \[CSD registration guide\]\(\/guides\/csd-registration\)\./g, "")
    .replace(/\[([^\]]+)\]\(\/guides\/csd-registration\)/g, "$1");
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

function stripUnconfirmed(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripUnconfirmed);
  if (!value || typeof value !== "object") return value;
  const node = { ...(value as Record<string, unknown>) };
  if (!editorial.authorConfirmed) delete node.author;
  if (!editorial.publishedDateConfirmed) delete node.datePublished;
  delete node.reviewedBy;
  delete node.offers;
  delete node.sameAs;
  for (const key of Object.keys(node)) node[key] = stripUnconfirmed(node[key]);
  return node;
}

function pageGraph(raw: string, faqs: { q: string; a: string }[]): Record<string, unknown> {
  const script = raw.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
  const parsed = script ? (JSON.parse(script[1]) as { "@graph"?: Record<string, unknown>[] }) : { "@graph": [] };
  const graph = ((stripUnconfirmed(parsed["@graph"] ?? []) as Record<string, unknown>[]) ?? []).map((node) => {
    if (node["@type"] !== "FAQPage") return node;
    return {
      ...node,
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

export function launchSeo(path: string): LaunchSeoDoc | null {
  const file = files[path];
  if (!file) return null;
  const raw = readFileSync(join(process.cwd(), "content/seo", file), "utf8");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return null;
  const front = match[1];
  const draft = path === csdGuide.path && csdGuide.draft;
  const sourceBody = match[2]
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")
    .replace(/^\[Home\]\(\/\) > .*$/m, "")
    .replace(/^# .*$/m, "")
    .replace(/^Written by \[AUTHOR\] \| Reviewed by \[REVIEWER\] \| Last reviewed: .*$/m, "")
    .replace(/\*\*Join the waitlist\*\*/g, "[Join the waitlist](/waitlist)")
    .trim();
  const body = withoutDraftLinks(withLaunchPrices(sourceBody));
  const faqs = faqsFrom(body);
  const html = (marked.parse(body, { async: false }) as string).replace(
    /<a href="\/waitlist">Join the waitlist<\/a>/g,
    '<a class="btn btn-primary" href="/waitlist">Join the waitlist</a>',
  );
  return {
    path,
    title: field(front, "title"),
    description: field(front, "meta_description"),
    h1: field(front, "h1"),
    canonical: field(front, "canonical"),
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
