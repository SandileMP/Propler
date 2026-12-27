import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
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
  "src/app/refunds",
  "src/app/legal",
  "src/app/guides/csd-registration",
  "src/app/favicon.ico",
  "src/app/logo.svg",
];

function moveAside(relative) {
  const from = join(root, relative);
  if (!existsSync(from)) return;
  const to = join(aside, relative);
  mkdirSync(dirname(to), { recursive: true });
  renameSync(from, to);
}

function restore() {
  if (!existsSync(aside)) return;
  const walk = (dir, prefix = "") => {
    for (const name of readdirSync(dir)) {
      const relative = prefix ? `${prefix}/${name}` : name;
      const current = join(dir, name);
      if (statSync(current).isDirectory()) walk(current, relative);
      else {
        const target = join(root, relative);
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

rmSync(aside, { recursive: true, force: true });
rmSync(join(root, "out"), { recursive: true, force: true });

let status = 1;
try {
  for (const relative of excluded) moveAside(relative);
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

const required = [
  "index.html",
  "pricing/index.html",
  "waitlist/index.html",
  "contact/index.html",
  "privacy/index.html",
  "terms/index.html",
  "paia/index.html",
  "register-a-company/index.html",
  "how-to-register-a-company/index.html",
  "cipc-annual-returns/index.html",
  "compliance/index.html",
  "after-registering-a-company/index.html",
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
];

const missing = required.filter((file) => !existsSync(join(out, file)));
if (missing.length) {
  console.error(`Static export is missing:\n${missing.join("\n")}`);
  process.exit(1);
}

const forbiddenPaths = ["app", "admin", "api", "start", "login", "legal", "guides/csd-registration"];
for (const relative of forbiddenPaths) {
  if (existsSync(join(out, relative))) {
    console.error(`Static export still contains ${relative}`);
    process.exit(1);
  }
}

const banned = [
  "[VERIFY]",
  "[AUTHOR]",
  "[REVIEWER]",
  "[PLACEHOLDER",
  "sameAs",
  "/guides/csd-registration",
  "regnest",
  "{BRAND}",
  "{domain}",
];

const failures = [];
for (const file of walkFiles(out)) {
  if (!/\.(html|txt|xml|js|json)$/.test(file)) continue;
  const text = readFileSync(file, "utf8");
  for (const token of banned) {
    if (text.includes(token)) failures.push(`${file.replace(root + "/", "")} contains ${token}`);
  }
}

const sitemap = readFileSync(join(out, "sitemap.xml"), "utf8");
if (!sitemap.includes("https://propler.co.za")) failures.push("sitemap.xml is missing the canonical origin");
if (sitemap.includes("csd-registration")) failures.push("sitemap.xml includes the CSD guide");
if (sitemap.includes("/app") || sitemap.includes("/admin")) failures.push("sitemap.xml includes a private route");

const robots = readFileSync(join(out, "robots.txt"), "utf8");
if (!/Allow:\s*\//.test(robots)) failures.push("robots.txt does not allow crawling");
if (/Disallow:\s*\/\s*$/m.test(robots)) failures.push("robots.txt disallows the site");

const home = readFileSync(join(out, "index.html"), "utf8");
if (!home.includes("PostalAddress") || !home.includes("ContactPoint")) {
  failures.push("homepage JSON-LD is missing PostalAddress or ContactPoint");
}
if (!home.includes("733B Christiaan Street") || !home.includes("support@propler.co.za")) {
  failures.push("homepage is missing the confirmed contact details");
}

const waitlist = readFileSync(join(out, "waitlist/index.html"), "utf8");
if (!waitlist.includes("/api/waitlist") && !walkFiles(join(out, "_next")).some((file) => file.endsWith(".js") && readFileSync(file, "utf8").includes("/api/waitlist"))) {
  failures.push("waitlist export does not post to /api/waitlist");
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("build:static wrote out/ with clean URLs as path/index.html");
