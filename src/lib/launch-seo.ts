import { readFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";

export type LaunchSeoDoc = {
  path: string;
  title: string;
  description: string;
  h1: string;
  canonical: string;
  html: string;
  faqs: { q: string; a: string }[];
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

function launchCopy(text: string): string {
  return text
    .replace(/\[AUTHOR\]/g, "Sandile Phensulo")
    .replace(/\[REVIEWER\]/g, "Sandile Phensulo")
    .replace(/\s*\[VERIFY\]/g, "")
    .replace(/free \./g, "free.")
    .replace(/provisional launch prices?/gi, "launch pricing")
    .replace(/coming soon/gi, "launching soon");
}

function faqsFrom(markdown: string): { q: string; a: string }[] {
  const start = markdown.search(/^## Frequently asked questions\s*$/m);
  if (start < 0) return [];
  const rest = markdown.slice(start).replace(/^## Frequently asked questions\s*/, "");
  const end = rest.search(/^## /m);
  const block = end >= 0 ? rest.slice(0, end) : rest;
  const faqs: { q: string; a: string }[] = [];
  const parts = block.split(/^### /m).slice(1);
  for (const part of parts) {
    const [question, ...answer] = part.split("\n");
    const text = answer.join("\n").replace(/Propler is not taking orders yet\.[\s\S]*$/, "").trim();
    if (question && text) faqs.push({ q: question.trim(), a: text.replace(/\s+/g, " ") });
  }
  return faqs;
}

export function launchSeo(path: string): LaunchSeoDoc | null {
  const file = files[path];
  if (!file) return null;
  const raw = readFileSync(join(process.cwd(), "content/seo", file), "utf8");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return null;
  const front = match[1];
  const body = launchCopy(match[2]
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")
    .replace(/^\[Home\]\(\/\) > .*$/m, "")
    .replace(/^# .*$/m, "")
    .replace(/^Written by \[AUTHOR\] \| Reviewed by \[REVIEWER\] \| Last reviewed: .*$/m, "")
    .replace(/^Written by Sandile Phensulo \| Reviewed by Sandile Phensulo \| Last reviewed: .*$/m, "")
    .replace(/\*\*Join the waitlist\*\*/g, "[Join the waitlist](/waitlist)"))
    .replace(/^>\s*This article is general information only\..*$/m, "")
    .trim();
  const html = marked.parse(body, { async: false }) as string;
  return {
    path,
    title: launchCopy(field(front, "title")),
    description: launchCopy(field(front, "meta_description")),
    h1: launchCopy(field(front, "h1")),
    canonical: field(front, "canonical"),
    html,
    faqs: faqsFrom(launchCopy(match[2])),
  };
}

export function launchSeoPaths(): string[] {
  return Object.keys(files);
}
