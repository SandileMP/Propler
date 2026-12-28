import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { homepage } from "../src/content/homepage.ts";
import {
  attributionFromCookieHeader,
  attributionFromSearch,
  encodeAttributionCookie,
  keepFirstTouch,
  resolveAttribution,
  sanitizeAttribution,
} from "../src/lib/attribution.ts";
import { getCustomer, listWaitlist, putCustomer } from "../src/lib/data.ts";
import { rememberSignupAttribution } from "../src/lib/signup-attribution.ts";
import { middleware } from "../src/middleware.ts";
import { resetMemoryStore } from "../src/lib/store.ts";
import { POST as waitlistPost } from "../src/app/api/waitlist/route.ts";

const launchQuery = "utm_source=linkedin&utm_medium=organic_social&utm_campaign=launch_dec26&utm_content=d1_founder_launch";

test("homepage microcopy uses launch price while catalogue labels stay launch pricing", () => {
  assert.equal(homepage.hero.microcopy.includes("launch pricing price"), false);
  assert.match(homepage.hero.microcopy, /R749 launch price/);
  assert.match(homepage.start.registrationTitle, /launch pricing/);
});

test("a direct visit with no UTMs still records the landing path", () => {
  const captured = attributionFromSearch("", "/pricing", "");
  assert.equal(captured.utm_source, "");
  assert.equal(captured.utm_medium, "");
  assert.equal(captured.utm_campaign, "");
  assert.equal(captured.landing_path, "/pricing");
  assert.ok(captured.captured_at);
});

test("internal navigation keeps the first-touch UTMs", () => {
  const first = attributionFromSearch(`?${launchQuery}`, "/waitlist", "https://www.linkedin.com/");
  const later = attributionFromSearch("?utm_source=newsletter&utm_campaign=other", "/pricing", "https://propler.co.za/waitlist");
  const kept = keepFirstTouch(first, later);
  assert.equal(kept.utm_source, "linkedin");
  assert.equal(kept.utm_medium, "organic_social");
  assert.equal(kept.utm_campaign, "launch_dec26");
  assert.equal(kept.utm_content, "d1_founder_launch");
  assert.equal(kept.landing_path, `/waitlist?${launchQuery}`);
  assert.equal(kept.captured_at, first.captured_at);
});

test("server validation drops invalid tokens, emails, and names from URLs", () => {
  const cleaned = sanitizeAttribution({
    utm_source: "LinkedIn",
    utm_medium: "organic social",
    utm_campaign: "launch_dec26",
    utm_content: "d1_founder_launch",
    utm_term: "a".repeat(101),
    ref: "partner_ok",
    referrer: "https://example.com/path?email=person@example.com&utm_source=linkedin",
    landing_path: "/waitlist?utm_source=linkedin&email=person@example.com&name=Sandile",
    captured_at: "2026-12-28T09:00:00.000Z",
    heard_about: "other",
    heard_about_other: "A workshop",
  });
  assert.equal(cleaned.utm_source, "linkedin");
  assert.equal(cleaned.utm_medium, "");
  assert.equal(cleaned.utm_campaign, "launch_dec26");
  assert.equal(cleaned.utm_term, "");
  assert.equal(cleaned.ref, "partner_ok");
  assert.equal(cleaned.referrer.includes("person@example.com"), false);
  assert.equal(cleaned.referrer.includes("utm_source=linkedin"), true);
  assert.equal(cleaned.landing_path.includes("email="), false);
  assert.equal(cleaned.landing_path.includes("name="), false);
  assert.equal(cleaned.landing_path.includes("utm_source=linkedin"), true);
  assert.equal(cleaned.heard_about, "other");
  assert.equal(cleaned.heard_about_other, "A workshop");
});

test("the first page view sets a functional attribution cookie and later pages keep it", () => {
  const first = middleware(new NextRequest(`https://propler.co.za/waitlist?${launchQuery}`, {
    method: "GET",
    headers: { host: "propler.co.za", referer: "https://www.linkedin.com/feed/" },
  }));
  assert.equal(first.status, 200);
  const cookie = first.cookies.get("propler_attr")?.value ?? "";
  assert.ok(cookie);
  const stored = attributionFromCookieHeader(`propler_attr=${cookie}`);
  assert.equal(stored.utm_source, "linkedin");
  assert.equal(stored.utm_campaign, "launch_dec26");
  assert.equal(stored.landing_path, `/waitlist?${launchQuery}`);

  const later = middleware(new NextRequest("https://propler.co.za/pricing?utm_source=newsletter", {
    method: "GET",
    headers: { host: "propler.co.za", cookie: `propler_attr=${cookie}` },
  }));
  assert.equal(later.cookies.get("propler_attr"), undefined);
  const resolved = resolveAttribution(
    attributionFromSearch("?utm_source=newsletter", "/pricing", ""),
    stored,
  );
  assert.equal(resolved.utm_source, "linkedin");
  assert.equal(resolved.landing_path, `/waitlist?${launchQuery}`);
});

test("waitlist signup saves sanitized first-touch attribution", async () => {
  resetMemoryStore();
  const response = await waitlistPost(new Request("https://propler.co.za/api/waitlist", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
    },
    body: JSON.stringify({
      name: "Launch Reader",
      email: "reader@example.com",
      consent: true,
      marketing: false,
      interests: ["registration"],
      source: "/waitlist",
      utm_source: "linkedin",
      utm_medium: "organic_social",
      utm_campaign: "launch_dec26",
      utm_content: "d1_founder_launch",
      landing_path: `/waitlist?${launchQuery}`,
      referrer: "https://www.linkedin.com/",
      captured_at: "2026-12-28T09:00:00.000Z",
      heard_about: "linkedin",
    }),
  }));
  assert.equal(response.status, 200);
  const rows = await listWaitlist();
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.utm_source, "linkedin");
  assert.equal(rows[0]?.utm_medium, "organic_social");
  assert.equal(rows[0]?.utm_campaign, "launch_dec26");
  assert.equal(rows[0]?.utm_content, "d1_founder_launch");
  assert.equal(rows[0]?.heard_about, "linkedin");
  assert.equal(String(rows[0]?.landing_path ?? "").includes("/waitlist?"), true);
});

test("a later registration keeps the first-touch signup attribution", async () => {
  resetMemoryStore();
  const first = attributionFromSearch(`?${launchQuery}`, "/waitlist", "https://www.linkedin.com/");
  await rememberSignupAttribution("founder@example.com", first);
  await putCustomer({
    id: "77777777-7777-7777-7777-777777777777",
    owner_sub: "email:founder@example.com",
    stage: "production",
    email: "founder@example.com",
    display_name: "Founder",
  });
  const { attachPendingAttribution } = await import("../src/lib/signup-attribution.ts");
  const created = await getCustomer("77777777-7777-7777-7777-777777777777");
  const attached = await attachPendingAttribution(created!);
  assert.equal(attached.utm_source, "linkedin");
  assert.equal(attached.utm_campaign, "launch_dec26");
  assert.equal(attached.landing_path, `/waitlist?${launchQuery}`);
  await rememberSignupAttribution("founder@example.com", attributionFromSearch("?utm_source=newsletter", "/pricing", ""));
  const kept = await getCustomer("77777777-7777-7777-7777-777777777777");
  assert.equal(kept?.utm_source, "linkedin");
  assert.equal(kept?.utm_campaign, "launch_dec26");
});

test("waitlist cookie attribution is stored when the form fields are empty", async () => {
  resetMemoryStore();
  const captured = attributionFromSearch(`?${launchQuery}`, "/waitlist", "");
  const response = await waitlistPost(new Request("https://propler.co.za/api/waitlist", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      cookie: `propler_attr=${encodeAttributionCookie(captured)}`,
    },
    body: JSON.stringify({
      name: "Cookie Reader",
      email: "cookie@example.com",
      consent: true,
      source: "/waitlist",
    }),
  }));
  assert.equal(response.status, 200);
  const rows = await listWaitlist();
  assert.equal(rows[0]?.utm_source, "linkedin");
  assert.equal(rows[0]?.utm_content, "d1_founder_launch");
});
