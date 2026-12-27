import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

function runCheck(dir: string) {
  return spawnSync(process.execPath, ["scripts/placeholder-check.mjs", dir], {
    encoding: "utf8",
  });
}

function writePublicFiles(dir: string, indexHtml: string) {
  writeFileSync(join(dir, "index.html"), indexHtml);
  writeFileSync(
    join(dir, "llms.txt"),
    "# Propler\n\nComing soon.\n\n- Propler Consulting\n- Probility\n- https://propler.co.za/\n- 733B Christiaan Street, Pretoria East, 0081, South Africa\n- +27 65 815 2376\n- https://wa.me/27658152376\n- support@propler.co.za\n",
  );
  writeFileSync(join(dir, "robots.txt"), "Sitemap: https://propler.co.za/sitemap.xml\n");
  writeFileSync(join(dir, "sitemap.xml"), "<urlset><url><loc>https://propler.co.za/</loc></url></urlset>\n");
}

test("placeholder check fails when a public file contains an injected placeholder", () => {
  const dir = mkdtempSync(join(tmpdir(), "placeholder-dirty-"));
  writePublicFiles(dir, "<html><body>{BRAND} {{domain}} [STREET ADDRESS] RegNest</body></html>");
  const result = runCheck(dir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /\{BRAND\}/);
});

test("placeholder check fails when published output contains [VERIFY]", () => {
  const dir = mkdtempSync(join(tmpdir(), "placeholder-verify-"));
  writePublicFiles(dir, "<html><body>Direct registration is free [VERIFY].</body></html>");
  const result = runCheck(dir);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /\[VERIFY\]/);
});

test("placeholder check passes a clean public file", () => {
  const dir = mkdtempSync(join(tmpdir(), "placeholder-clean-"));
  writePublicFiles(
    dir,
    `<html><head>
      <link rel="canonical" href="https://propler.co.za/"/>
      <meta property="og:url" content="https://propler.co.za/"/>
      <meta property="og:site_name" content="Propler"/>
      <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"Propler","legalName":"Propler (Pty) Ltd","vatID":"4930308939","identifier":{"@type":"PropertyValue","name":"Company registration number","value":"2017/182674/07"},"address":{"@type":"PostalAddress","streetAddress":"733B Christiaan Street","addressLocality":"Pretoria East","postalCode":"0081","addressCountry":"ZA"},"contactPoint":{"@type":"ContactPoint","contactType":"customer support","telephone":"+27658152376","email":"support@propler.co.za","areaServed":"ZA","availableLanguage":"en"},"brand":{"@type":"Brand","name":"Propler Consulting"},"subOrganization":{"@type":"Organization","name":"Probility"}},{"@type":"WebSite","name":"Propler"}]}</script>
    </head><body>Propler</body></html>`,
  );
  const result = runCheck(dir);
  assert.equal(result.status, 0, result.stderr);
});
