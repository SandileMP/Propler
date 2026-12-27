import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const patterns = [
  { name: "{BRAND}", files: /\.(html|txt|xml|js|json|css)$/, test: (text) => text.includes("{BRAND}") },
  { name: "{domain}", files: /\.(html|txt|xml|js|json|css)$/, test: (text) => text.includes("{domain}") },
  { name: "{{...}}", files: /\.(html|txt|xml|json)$/, test: (text) => /\{\{\s*[A-Za-z_][A-Za-z0-9_.-]*\s*\}\}/.test(text) },
  { name: "[STREET ADDRESS]", files: /\.(html|txt|xml|js|json|css)$/, test: (text) => text.includes("[STREET ADDRESS]") },
  { name: "[CITY]", files: /\.(html|txt|xml|js|json|css)$/, test: (text) => text.includes("[CITY]") },
  { name: "[PROVINCE]", files: /\.(html|txt|xml|js|json|css)$/, test: (text) => text.includes("[PROVINCE]") },
  { name: "[POSTAL CODE]", files: /\.(html|txt|xml|js|json|css)$/, test: (text) => text.includes("[POSTAL CODE]") },
  { name: "[PLACEHOLDER", files: /\.(html|txt|xml|js|json|css)$/, test: (text) => text.includes("[PLACEHOLDER") },
  { name: "[AUTHOR]", files: /\.(html|txt|xml|json)$/, test: (text) => text.includes("[AUTHOR]") },
  { name: "[REVIEWER]", files: /\.(html|txt|xml|json)$/, test: (text) => text.includes("[REVIEWER]") },
  { name: "[VERIFY]", files: /\.(html|txt|xml|js|json)$/, test: (text) => text.includes("[VERIFY]") },
  { name: "social placeholder", files: /\.(html|txt|xml|json)$/, test: (text) => /\[(LINKEDIN|TWITTER|FACEBOOK|INSTAGRAM|SOCIAL)[^\]]*\]/i.test(text) },
  { name: "RegNest", files: /\.(html|txt|xml|js|json|css)$/, test: (text) => /regnest/i.test(text) },
  { name: "sameAs", files: /\.(html|txt|xml|json)$/, test: (text) => text.includes("sameAs") },
];

const nap = {
  address: "733B Christiaan Street, Pretoria East, 0081, South Africa",
  phone: "+27 65 815 2376",
  email: "support@propler.co.za",
  whatsapp: "https://wa.me/27658152376",
};

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

export function scanPublicOutput(dir) {
  const failures = [];
  for (const file of walk(dir)) {
    const text = readFileSync(file, "utf8");
    const shown = relative(dir, file) || file;
    for (const pattern of patterns) {
      if (!pattern.files.test(file)) continue;
      if (pattern.test(text)) failures.push(`${shown} contains ${pattern.name}`);
    }
  }
  return failures;
}

export function validateJsonLd(dir) {
  const failures = [];
  for (const file of walk(dir)) {
    if (!file.endsWith(".html")) continue;
    const html = readFileSync(file, "utf8");
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    for (const block of blocks) {
      let data;
      try {
        data = JSON.parse(block[1]);
      } catch {
        failures.push(`${relative(dir, file)} has invalid JSON-LD`);
        continue;
      }
      const serialized = JSON.stringify(data);
      if (serialized.includes('"Offer"') || serialized.includes("OfferCatalog")) {
        failures.push(`${relative(dir, file)} JSON-LD contains Offer schema`);
      }
      if (serialized.includes("sameAs")) failures.push(`${relative(dir, file)} JSON-LD contains sameAs`);
      const nodes = data["@graph"] ?? [data];
      for (const node of nodes) {
        if (node["@type"] === "Organization" && node.name === "Propler") {
          if (node.legalName !== "Propler (Pty) Ltd") failures.push(`${relative(dir, file)} Organization is missing the legal name`);
          if (node.brand?.name !== "Propler Consulting") failures.push(`${relative(dir, file)} Organization is missing the Propler Consulting brand`);
          if (node.subOrganization?.name !== "Probility") failures.push(`${relative(dir, file)} Organization is missing the Probility subsidiary`);
          if (node.vatID !== "4930308939") failures.push(`${relative(dir, file)} Organization is missing the VAT number`);
          if (node.identifier?.value !== "2017/182674/07") failures.push(`${relative(dir, file)} Organization is missing the registration number`);
          if (node.address?.["@type"] !== "PostalAddress") failures.push(`${relative(dir, file)} Organization is missing a PostalAddress`);
          if (node.address?.streetAddress !== "733B Christiaan Street") failures.push(`${relative(dir, file)} Organization street address is wrong`);
          if (node.address?.addressLocality !== "Pretoria East") failures.push(`${relative(dir, file)} Organization locality is wrong`);
          if (node.address?.postalCode !== "0081") failures.push(`${relative(dir, file)} Organization postal code is wrong`);
          if (node.address?.addressCountry !== "ZA") failures.push(`${relative(dir, file)} Organization country is wrong`);
          if (node.contactPoint?.["@type"] !== "ContactPoint") failures.push(`${relative(dir, file)} Organization is missing a ContactPoint`);
          if (node.contactPoint?.contactType !== "customer support") failures.push(`${relative(dir, file)} ContactPoint type is wrong`);
          if (node.contactPoint?.telephone !== "+27658152376") failures.push(`${relative(dir, file)} ContactPoint telephone is wrong`);
          if (node.contactPoint?.email !== nap.email) failures.push(`${relative(dir, file)} ContactPoint email is wrong`);
          if (node.contactPoint?.areaServed !== "ZA") failures.push(`${relative(dir, file)} ContactPoint areaServed is wrong`);
          if (node.contactPoint?.availableLanguage !== "en") failures.push(`${relative(dir, file)} ContactPoint language is wrong`);
          if (node.sameAs) failures.push(`${relative(dir, file)} Organization contains sameAs`);
        }
        if (node["@type"] === "Service" && node.provider?.["@id"] !== "https://propler.co.za/#organization") {
          failures.push(`${relative(dir, file)} Service provider is not the Propler organization`);
        }
        if ((node["@type"] === "Article" || node["@type"] === "WebPage") && node.publisher?.["@id"] !== "https://propler.co.za/#organization") {
          failures.push(`${relative(dir, file)} publisher is not the Propler organization`);
        }
        if (node["@type"] === "Article" || (node["@type"] === "WebPage" && (node.author || node.datePublished))) {
          if (node.author?.name !== "Sandile Phensulo") {
            failures.push(`${relative(dir, file)} is missing the confirmed author`);
          }
          if (node.reviewedBy?.name !== "Sandile Phensulo") {
            failures.push(`${relative(dir, file)} is missing the confirmed reviewer`);
          }
          if (node.datePublished !== "2026-12-27") {
            failures.push(`${relative(dir, file)} is missing the confirmed publication date`);
          }
        }
        if (node["@type"] === "BreadcrumbList") {
          for (const item of node.itemListElement ?? []) {
            const href = typeof item.item === "string" ? item.item : item.item?.["@id"];
            if (!href || !String(href).startsWith("https://propler.co.za")) {
              failures.push(`${relative(dir, file)} breadcrumb is not on https://propler.co.za`);
            }
          }
        }
      }
    }
  }
  return failures;
}

export function validateSeoTags(dir) {
  const failures = [];
  for (const file of walk(dir)) {
    if (!file.endsWith("index.html")) continue;
    const html = readFileSync(file, "utf8");
    if (/name="robots" content="[^"]*noindex/.test(html)) continue;
    const canonicals = [...html.matchAll(/rel="canonical" href="([^"]+)"/g)].map((match) => match[1]);
    const ogUrls = [...html.matchAll(/property="og:url" content="([^"]+)"/g)].map((match) => match[1]);
    const siteNames = [...html.matchAll(/property="og:site_name" content="([^"]+)"/g)].map((match) => match[1]);
    const shown = relative(dir, file);
    if (canonicals.length !== 1) failures.push(`${shown} does not have one canonical`);
    if (canonicals[0] && !canonicals[0].startsWith("https://propler.co.za")) failures.push(`${shown} canonical is not on https://propler.co.za`);
    if (ogUrls.length !== 1 || ogUrls[0] !== canonicals[0]) failures.push(`${shown} og:url does not match the canonical`);
    if (siteNames[0] !== "Propler") failures.push(`${shown} og:site_name is not Propler`);
  }
  return failures;
}

export function validatePublicFiles(dir) {
  const failures = [];
  for (const file of ["llms.txt", "robots.txt", "sitemap.xml"]) {
    try {
      readFileSync(join(dir, file), "utf8");
    } catch {
      failures.push(`${file} is missing`);
    }
  }
  if (failures.length) return failures;
  const llms = readFileSync(join(dir, "llms.txt"), "utf8");
  for (const needle of ["Propler", "Propler Consulting", "Probility", "Coming soon", "https://propler.co.za", nap.address, nap.phone, nap.email, nap.whatsapp]) {
    if (!llms.includes(needle)) failures.push(`llms.txt is missing ${needle}`);
  }
  const robots = readFileSync(join(dir, "robots.txt"), "utf8");
  if (!robots.includes("Sitemap: https://propler.co.za/sitemap.xml")) failures.push("robots.txt sitemap URL is not https://propler.co.za/sitemap.xml");
  const sitemap = readFileSync(join(dir, "sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  if (!locs.length || locs.some((loc) => !loc.startsWith("https://propler.co.za"))) {
    failures.push("sitemap.xml URLs are not all on https://propler.co.za");
  }
  return failures;
}

export function checkPublicOutput(dir) {
  return [
    ...scanPublicOutput(dir),
    ...validateJsonLd(dir),
    ...validateSeoTags(dir),
    ...validatePublicFiles(dir),
  ];
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  const root = process.argv[2] || "out";
  const failures = checkPublicOutput(root);
  if (failures.length) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
  console.log(`placeholder-check: ok (${root})`);
}
