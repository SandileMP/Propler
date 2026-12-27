import { readFile } from "node:fs/promises";

const brandSource = await readFile("src/config/brand.ts", "utf8");
const seoSource = await readFile("src/config/seo.ts", "utf8");
const pagesSource = await readFile("src/content/seo-pages.ts", "utf8");
const homeSource = await readFile("src/app/page.tsx", "utf8");
const navSource = await readFile("src/config/navigation.ts", "utf8");

const name = brandSource.match(/name:\s*"([^"]+)"/)?.[1] ?? "";
const domain = brandSource.match(/domain:\s*"([^"]+)"/)?.[1] ?? "";
const failOnPlaceholders = /failBuildOnBrandPlaceholders:\s*true/.test(seoSource);

const failures = [];

if (failOnPlaceholders) {
  if (!name || name.includes("[") || name.includes("{") || name === "Brand") {
    failures.push(`Brand name is still a placeholder: ${name || "(missing)"}`);
  }
  if (!domain || domain.includes("[") || domain.includes("{") || domain === "example.co.za") {
    failures.push(`Brand domain is still a placeholder: ${domain || "(missing)"}`);
  }
  const { readdirSync, readFileSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const tokens = ["{BRAND}", "{domain}", "RegNest", "regnest.co.za", "[STREET ADDRESS]", "[CITY]", "[PROVINCE]", "[POSTAL CODE]"];
  const roots = ["src/app", "src/components", "src/content", "public", "content"];
  const walk = (dir, files = []) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) walk(path, files);
      else files.push(path);
    }
    return files;
  };
  for (const root of roots) {
    for (const file of walk(root)) {
      if (!/\.(ts|tsx|md|txt|json|html|svg)$/.test(file)) continue;
      const text = readFileSync(file, "utf8");
      for (const token of tokens) {
        if (text.includes(token)) failures.push(`${file} contains ${token}`);
      }
      if (/\{\{\s*[A-Za-z_][A-Za-z0-9_.-]*\s*\}\}/.test(text)) failures.push(`${file} contains a {{...}} placeholder`);
    }
  }
}

const pageBlocks = pagesSource.split(/page\(\{/).slice(1);
const pages = pageBlocks.map((block) => {
  const path = block.match(/path:\s*"([^"]+)"/)?.[1] ?? "";
  const title = block.match(/title:\s*"([^"]+)"/)?.[1] ?? "";
  const h1 = block.match(/h1:\s*"([^"]+)"/)?.[1] ?? "";
  const description = block.match(/description:\s*(?:`([^`]+)`|"([^"]+)")/);
  const primary = block.match(/primaryKeyword:\s*"([^"]+)"/)?.[1] ?? "";
  const secondaryBlock = block.match(/secondaryKeywords:\s*\[([^\]]*)\]/)?.[1] ?? "";
  const secondary = [...secondaryBlock.matchAll(/"([^"]+)"/g)].map((item) => item[1]);
  const related = [...block.matchAll(/href:\s*"(\/[^"]+)"/g)].map((item) => item[1]);
  const hub = block.match(/hub:\s*"([^"]+)"/)?.[1];
  return { path, title, h1, description: description?.[1] ?? description?.[2] ?? "", primary, secondary, related, hub };
});

const homePrimary = `${name.toLowerCase()} south africa`;
const primaries = new Map([["/", homePrimary]]);
for (const page of pages) {
  if (primaries.has(page.primary) || [...primaries.values()].includes(page.primary)) {
    failures.push(`Duplicate primary keyword: ${page.primary}`);
  }
  primaries.set(page.path, page.primary);
}
const primaryValues = new Set(primaries.values());
for (const page of pages) {
  for (const keyword of page.secondary) {
    if (primaryValues.has(keyword)) failures.push(`Secondary keyword is another page's primary keyword: ${keyword}`);
  }
}

const titles = new Set();
const h1s = new Set();
const descriptions = new Set();
for (const page of pages) {
  if (titles.has(page.title)) failures.push(`Duplicate title: ${page.title}`);
  if (h1s.has(page.h1)) failures.push(`Duplicate H1: ${page.h1}`);
  if (page.description && descriptions.has(page.description)) failures.push(`Duplicate description on ${page.path}`);
  titles.add(page.title);
  h1s.add(page.h1);
  if (page.description) descriptions.add(page.description);
}

const launchPaths = [
  "/register-a-company",
  "/how-to-register-a-company",
  "/cipc-annual-returns",
  "/compliance",
  "/after-registering-a-company",
  "/guides/csd-registration",
  "/guides/b-bbee-affidavit",
  "/beneficial-ownership",
  "/company-registration-cost",
  "/sars-company-registration",
  "/business-email",
  "/uif-coida-registration",
  "/vat-registration",
  "/co-za-domain",
  "/credit-score/good-credit-score",
];
const published = new Set([
  "/",
  "/pricing",
  "/contact",
  "/privacy",
  "/terms",
  "/refunds",
  "/paia",
  "/ecta",
  "/waitlist",
  ...launchPaths,
]);
const linked = new Set();
for (const source of [homeSource, navSource]) {
  for (const match of source.matchAll(/href(?:=|:)\s*"(\/[^"]*)"/g)) linked.add(match[1].split("#")[0] || "/");
}
for (const page of pages) {
  for (const href of page.related) linked.add(href);
  if (page.hub) linked.add(page.hub);
  if (page.hub) linked.add(page.path);
}
for (const path of launchPaths) {
  if (!linked.has(path)) failures.push(`Launch path is not linked from home, nav, footer or related pages: ${path}`);
}
if (!navSource.includes('"/credit-score/good-credit-score"')) {
  failures.push("Footer or navigation does not link to /credit-score/good-credit-score");
}
if (!homeSource.includes("/guides/csd-registration") && !navSource.includes("/guides/csd-registration")) {
  failures.push("Published navigation does not link to the CSD guide");
}
for (const hub of ["/register-a-company", "/after-registering-a-company", "/compliance", "/business-email", "/pricing"]) {
  if (!homeSource.includes(`href="${hub}"`) && !navSource.includes(`"${hub}"`)) {
    failures.push(`Home or navigation does not link to ${hub}`);
  }
}
for (const page of pages) {
  for (const href of page.related) {
    if (href.startsWith("/") && !published.has(href)) failures.push(`${page.path} links to unpublished path ${href}`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`seo-check: ok (${failOnPlaceholders ? "placeholder check on" : "placeholder check off"})`);
