import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const aside = join(root, ".static-aside");

/** Routes and runtime files that cannot ship in the public static export. */
const excluded = [
  "src/middleware.ts",
  "src/app/admin",
  "src/app/api",
  "src/app/app",
  "src/app/start",
  "src/app/login",
  "src/app/invite",
  "src/app/about",
  "src/app/help",
  "src/app/editorial-policy",
  "src/app/affiliate-disclosure",
  "src/app/legal",
  "src/app/favicon.ico",
  "src/app/logo.svg",
];

function moveAside(relativePath) {
  const from = join(root, relativePath);
  if (!existsSync(from)) return;
  const to = join(aside, relativePath);
  mkdirSync(dirname(to), { recursive: true });
  renameSync(from, to);
}

function restore() {
  if (!existsSync(aside)) return;
  const walk = (dir, prefix = "") => {
    for (const name of readdirSync(dir)) {
      const relativePath = prefix ? `${prefix}/${name}` : name;
      const current = join(dir, name);
      if (statSync(current).isDirectory()) walk(current, relativePath);
      else {
        const target = join(root, relativePath);
        mkdirSync(dirname(target), { recursive: true });
        renameSync(current, target);
      }
    }
  };
  walk(aside);
  rmSync(aside, { recursive: true, force: true });
}

function walkFiles(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walkFiles(path, files);
    else files.push(path);
  }
  return files;
}

function resolveExport(urlPath) {
  const clean = urlPath.split("#")[0].split("?")[0];
  if (!clean || clean === "/") return join(root, "out", "index.html");
  const trimmed = clean.replace(/\/$/, "");
  const candidates = [
    join(root, "out", trimmed),
    join(root, "out", `${trimmed}.html`),
    join(root, "out", trimmed, "index.html"),
  ];
  return candidates.find((file) => existsSync(file) && statSync(file).isFile()) ?? null;
}

rmSync(aside, { recursive: true, force: true });
rmSync(join(root, "out"), { recursive: true, force: true });

let status = 1;
try {
  for (const relativePath of excluded) moveAside(relativePath);
  const result = spawnSync("npx", ["next", "build"], {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      STATIC_EXPORT: "1",
      SITE_ORIGIN: "https://propler.co.za",
      LAUNCH_MODE: "prelaunch",
    },
  });
  status = result.status ?? 1;
} finally {
  restore();
}

if (status !== 0) process.exit(status);

const out = join(root, "out");
if (!existsSync(join(out, "index.html"))) {
  console.error("Static export is missing out/index.html");
  process.exit(1);
}

const sitemapPaths = [
  "/",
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
  "/pricing",
  "/waitlist",
  "/contact",
  "/privacy",
  "/terms",
  "/refunds",
  "/paia",
  "/ecta",
];

writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPaths
    .map((path) => `  <url>\n    <loc>https://propler.co.za${path === "/" ? "/" : `${path}/`}</loc>\n    <lastmod>2026-12-27</lastmod>\n  </url>`)
    .join("\n")}\n</urlset>\n`,
);

writeFileSync(join(out, "robots.txt"), readFileSync(join(root, "public", "robots.txt")));

const launchCanonicals = {
  "register-a-company/index.html": "https://propler.co.za/register-a-company",
  "how-to-register-a-company/index.html": "https://propler.co.za/how-to-register-a-company",
  "cipc-annual-returns/index.html": "https://propler.co.za/cipc-annual-returns",
  "compliance/index.html": "https://propler.co.za/compliance",
  "after-registering-a-company/index.html": "https://propler.co.za/after-registering-a-company",
  "guides/csd-registration/index.html": "https://propler.co.za/guides/csd-registration",
  "guides/b-bbee-affidavit/index.html": "https://propler.co.za/guides/b-bbee-affidavit",
  "beneficial-ownership/index.html": "https://propler.co.za/beneficial-ownership",
  "company-registration-cost/index.html": "https://propler.co.za/company-registration-cost",
  "sars-company-registration/index.html": "https://propler.co.za/sars-company-registration",
  "business-email/index.html": "https://propler.co.za/business-email",
  "uif-coida-registration/index.html": "https://propler.co.za/uif-coida-registration",
  "vat-registration/index.html": "https://propler.co.za/vat-registration",
  "co-za-domain/index.html": "https://propler.co.za/co-za-domain",
  "credit-score/good-credit-score/index.html": "https://propler.co.za/credit-score/good-credit-score",
};

for (const [file, canonical] of Object.entries(launchCanonicals)) {
  const path = join(out, file);
  let html = readFileSync(path, "utf8");
  html = html.replace(/rel="canonical" href="[^"]+"/, `rel="canonical" href="${canonical}"`);
  html = html.replace(/property="og:url" content="[^"]+"/, `property="og:url" content="${canonical}"`);
  html = html.replace(/hrefLang="en-ZA" href="[^"]+"/, `hrefLang="en-ZA" href="${canonical}"`);
  html = html.replace(/hrefLang="x-default" href="[^"]+"/, `hrefLang="x-default" href="${canonical}"`);
  writeFileSync(path, html);
}

const required = [
  "index.html",
  "404.html",
  "pricing/index.html",
  "waitlist/index.html",
  "contact/index.html",
  "privacy/index.html",
  "terms/index.html",
  "refunds/index.html",
  "paia/index.html",
  "ecta/index.html",
  "register-a-company/index.html",
  "how-to-register-a-company/index.html",
  "cipc-annual-returns/index.html",
  "compliance/index.html",
  "after-registering-a-company/index.html",
  "guides/csd-registration/index.html",
  "guides/b-bbee-affidavit/index.html",
  "beneficial-ownership/index.html",
  "company-registration-cost/index.html",
  "sars-company-registration/index.html",
  "business-email/index.html",
  "uif-coida-registration/index.html",
  "vat-registration/index.html",
  "co-za-domain/index.html",
  "credit-score/good-credit-score/index.html",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
];

const missing = required.filter((file) => !existsSync(join(out, file)));
if (missing.length) {
  console.error(`Static export is missing:\n${missing.join("\n")}`);
  process.exit(1);
}

const forbiddenPaths = ["app", "admin", "api", "start", "login", "legal"];
for (const relativePath of forbiddenPaths) {
  if (existsSync(join(out, relativePath))) {
    console.error(`Static export still contains ${relativePath}`);
    process.exit(1);
  }
}

const banned = [
  "[VERIFY]",
  "[AUTHOR]",
  "[REVIEWER]",
  "[PLACEHOLDER",
  "sameAs",
  "regnest",
  "{BRAND}",
  "{domain}",
  "fully automated end to end",
  "gtag(",
  "googletagmanager",
  "google-analytics",
  "plausible.io",
];

const failures = [];
const htmlFiles = [];
for (const file of walkFiles(out)) {
  if (!/\.(html|txt|xml|js|json)$/.test(file)) continue;
  const text = readFileSync(file, "utf8");
  const shown = relative(root, file);
  for (const token of banned) {
    if (text.includes(token)) failures.push(`${shown} contains ${token}`);
  }
  if (file.endsWith(".html")) htmlFiles.push(file);
  if (/"@type"\s*:\s*"Offer"/.test(text) || text.includes('"OfferCatalog"')) {
    failures.push(`${shown} contains Offer schema`);
  }
  if (/name="(idNumber|id_number|identityNumber|kyc)"/i.test(text)) {
    failures.push(`${shown} contains an ID or KYC field`);
  }
}

const sitemap = readFileSync(join(out, "sitemap.xml"), "utf8");
if (!sitemap.includes("/guides/csd-registration")) failures.push("sitemap.xml is missing the CSD guide");
if (!readFileSync(join(out, "llms.txt"), "utf8").includes("/guides/csd-registration")) {
  failures.push("llms.txt is missing the CSD guide");
}
if (sitemap.includes("/app") || sitemap.includes("/admin")) failures.push("sitemap.xml includes a private route");

const robots = readFileSync(join(out, "robots.txt"), "utf8");
if (!robots.includes("Disallow: /api/") || !robots.includes("Sitemap: https://propler.co.za/sitemap.xml")) {
  failures.push("robots.txt does not match the launch rules");
}

const napNeedles = [
  "733B Christiaan Street, Pretoria East, 0081, South Africa",
  "+27 65 815 2376",
  "wa.me/27658152376",
  "support@propler.co.za",
];

function requireNap(label, html) {
  for (const needle of napNeedles) {
    if (!html.includes(needle)) failures.push(`${label} is missing ${needle}`);
  }
}

const home = readFileSync(join(out, "index.html"), "utf8");
requireNap("homepage", home);
if (!home.includes("Join the waitlist")) failures.push("homepage is missing the waitlist CTA");
if (/href="\/start"|href="\/app\/|href="\/app"|Pay now|Register my company/.test(home)) {
  failures.push("homepage still exposes checkout or registration");
}

for (const page of ["contact", "privacy", "terms", "paia", "ecta", "refunds"]) {
  requireNap(page, readFileSync(join(out, `${page}/index.html`), "utf8"));
}

const llms = readFileSync(join(out, "llms.txt"), "utf8");
requireNap("llms.txt", llms);

const credit = readFileSync(join(out, "credit-score/good-credit-score/index.html"), "utf8");
if (!credit.includes("This article is general information only")) {
  failures.push("credit score page is missing the credit disclaimer");
}
const register = readFileSync(join(out, "register-a-company/index.html"), "utf8");
if (!register.includes("<title>Propler Company Registration in South Africa | Pty Ltd</title>") && !register.includes("Propler Company Registration in South Africa | Pty Ltd")) {
  failures.push("register page title does not match the SEO spec");
}
if (!register.includes('rel="canonical" href="https://propler.co.za/register-a-company"')) {
  failures.push("register page canonical does not match the SEO spec");
}
if (!register.includes("Register a company in South Africa")) failures.push("register page H1 does not match the SEO spec");
if (!register.includes("Written by Sandile Phensulo") || !register.includes("Reviewed by Sandile Phensulo")) {
  failures.push("register page is missing the confirmed author and reviewer byline");
}
if (!register.includes("datePublished") || !register.includes("2026-12-27")) {
  failures.push("register page is missing the confirmed publication date");
}
if (!register.includes("provisional launch price")) failures.push("register page prices are not labelled as provisional launch prices");
if (!register.includes("Propler is not taking orders yet. Join the waitlist to hear when registration opens.")) {
  failures.push("register page is missing the not-taking-orders notice");
}
const csd = readFileSync(join(out, "guides/csd-registration/index.html"), "utf8");
if (/name="robots" content="[^"]*noindex/.test(csd)) failures.push("CSD guide is still marked noindex");
if (!csd.includes("free of charge")) failures.push("CSD guide does not state that direct registration is free of charge");
if (!csd.includes('rel="canonical"')) failures.push("CSD guide is missing a canonical");
if (!home.includes('href="/guides/csd-registration"')) failures.push("homepage does not link to the CSD guide");
const compliance = readFileSync(join(out, "compliance/index.html"), "utf8");
if (!compliance.includes('href="/credit-score/good-credit-score"')) {
  failures.push("a page other than the homepage is missing the credit score link");
}

const jsHas = (needle) => walkFiles(join(out, "_next")).some((file) => file.endsWith(".js") && readFileSync(file, "utf8").includes(needle));
if (!jsHas("/api/waitlist")) failures.push("waitlist export does not post to /api/waitlist");
if (!jsHas("/api/contact")) failures.push("contact export does not post to /api/contact");
if (!jsHas('name:"website"') && !jsHas("name:\\\"website\\\"") && !readFileSync(join(out, "waitlist/index.html"), "utf8").includes('name="website"')) {
  failures.push("waitlist export is missing the website honeypot");
}

const hrefs = /(?:href|src)=["']([^"']+)["']/g;
for (const file of htmlFiles) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(hrefs)) {
    const href = match[1];
    if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/api/")) continue;
    if (!resolveExport(href)) failures.push(`${relative(root, file)} links to missing ${href}`);
  }
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("build:static wrote out/ with clean URLs as path/index.html");
