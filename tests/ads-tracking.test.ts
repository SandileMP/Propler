import assert from "node:assert/strict";
import test from "node:test";
import { googleAdsClientConfig, googleAdsEnabled, googleAdsSendTo, googleAdsTagId } from "../src/config/ads.ts";
import { conversionDecision } from "../src/lib/ads-debug.ts";
import { googleAdsBootScript, googleAdsScriptSrc } from "../src/config/ads.ts";
import { consentModeDefault, consentModeUpdate, parseConsentChoice } from "../src/lib/consent-choice.ts";
import { attributionFromSearch, cleanClickId } from "../src/lib/attribution.ts";
import { checkoutApplication, createApplication } from "../src/lib/registration.ts";
import { browserPaymentConversion, recordOfflineConversion, verifiedPaidRegistration } from "../src/lib/conversions.ts";
import { getOrder, putCustomer, putOrder, putPayment } from "../src/lib/data.ts";
import { launchSeo } from "../src/lib/launch-seo.ts";
import { middleware } from "../src/middleware.ts";
import { NextRequest } from "next/server";
import { resetMemoryStore } from "../src/lib/store.ts";
import { GoogleAdsTag } from "../src/components/GoogleAdsTag.tsx";

test("Google tag stays off and loads no script when the tag id is unset", () => {
  const previous = process.env.GOOGLE_ADS_TAG_ID;
  delete process.env.GOOGLE_ADS_TAG_ID;
  assert.equal(googleAdsTagId(), "");
  assert.equal(googleAdsEnabled(), false);
  assert.equal(GoogleAdsTag(), null);
  assert.equal(googleAdsScriptSrc(), "");
  assert.equal(googleAdsBootScript({ ad_storage: "denied" }), "");
  if (previous) process.env.GOOGLE_ADS_TAG_ID = previous;
});

test("enabled Google tag builds send_to from the tag id and each label", () => {
  const previous = {
    tag: process.env.GOOGLE_ADS_TAG_ID,
    payment: process.env.GOOGLE_ADS_LABEL_PAYMENT,
    start: process.env.GOOGLE_ADS_LABEL_REG_START,
    signup: process.env.GOOGLE_ADS_LABEL_SIGNUP,
  };
  process.env.GOOGLE_ADS_TAG_ID = "AW-859485231";
  process.env.GOOGLE_ADS_LABEL_PAYMENT = "RdVlCIrc5tYdEK_o6pkD";
  process.env.GOOGLE_ADS_LABEL_REG_START = "2CQjCI3c5tYdEK_o6pkD";
  process.env.GOOGLE_ADS_LABEL_SIGNUP = "MkVHCJDc5tYdEK_o6pkD";
  try {
    assert.equal(googleAdsEnabled(), true);
    assert.equal(googleAdsSendTo("payment"), "AW-859485231/RdVlCIrc5tYdEK_o6pkD");
    assert.equal(googleAdsSendTo("registration_start"), "AW-859485231/2CQjCI3c5tYdEK_o6pkD");
    assert.equal(googleAdsSendTo("signup"), "AW-859485231/MkVHCJDc5tYdEK_o6pkD");
    assert.deepEqual(googleAdsClientConfig(), {
      payment: "AW-859485231/RdVlCIrc5tYdEK_o6pkD",
      registration_start: "AW-859485231/2CQjCI3c5tYdEK_o6pkD",
      signup: "AW-859485231/MkVHCJDc5tYdEK_o6pkD",
    });
    assert.equal(googleAdsScriptSrc(), "https://www.googletagmanager.com/gtag/js?id=AW-859485231");
    const boot = googleAdsBootScript({
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
    assert.match(boot, /AW-859485231\/MkVHCJDc5tYdEK_o6pkD/);
    assert.match(boot, /"ad_storage":"denied"/);
    process.env.GOOGLE_ADS_LABEL_SIGNUP = "AW-859485231/MkVHCJDc5tYdEK_o6pkD";
    assert.equal(googleAdsSendTo("signup"), "AW-859485231/MkVHCJDc5tYdEK_o6pkD");
  } finally {
    restoreEnv("GOOGLE_ADS_TAG_ID", previous.tag);
    restoreEnv("GOOGLE_ADS_LABEL_PAYMENT", previous.payment);
    restoreEnv("GOOGLE_ADS_LABEL_REG_START", previous.start);
    restoreEnv("GOOGLE_ADS_LABEL_SIGNUP", previous.signup);
  }
});

test("a consented waitlist signup is ready to fire the lead conversion", () => {
  const ready = conversionDecision({
    kind: "signup",
    transactionId: "waitlist-record-1",
    adsConsent: true,
    sendTo: "AW-859485231/MkVHCJDc5tYdEK_o6pkD",
    tagReady: true,
  });
  assert.equal(ready.fire, true);
  assert.equal(ready.event?.send_to, "AW-859485231/MkVHCJDc5tYdEK_o6pkD");
  assert.equal(ready.event?.transaction_id, "waitlist-record-1");
  const denied = conversionDecision({
    kind: "signup",
    transactionId: "waitlist-record-1",
    adsConsent: false,
    sendTo: "AW-859485231/MkVHCJDc5tYdEK_o6pkD",
    tagReady: true,
  });
  assert.equal(denied.fire, false);
  assert.equal(denied.event, null);
});

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

test("the content security policy allows Google Ads measurement hosts", () => {
  const response = middleware(new NextRequest("https://propler.co.za/waitlist"));
  const csp = response.headers.get("content-security-policy") ?? "";
  assert.match(csp, /https:\/\/www\.googletagmanager\.com/);
  assert.match(csp, /https:\/\/pagead2\.googlesyndication\.com/);
  assert.match(csp, /https:\/\/www\.googleadservices\.com/);
  assert.equal(csp.includes("unsafe-eval"), false);
});

test("consent mode defaults deny advertising and analytics", () => {
  assert.deepEqual(consentModeDefault, {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  const adsOnly = consentModeUpdate({ analytics: true, ads: true, personalization: false, decided: true });
  assert.equal(adsOnly.ad_storage, "granted");
  assert.equal(adsOnly.ad_user_data, "granted");
  assert.equal(adsOnly.ad_personalization, "denied");
  const personal = consentModeUpdate(parseConsentChoice(JSON.stringify({ analytics: false, ads: true, personalization: true, decided: true })));
  assert.equal(personal.ad_personalization, "granted");
});

test("checkout-open register page no longer says coming soon", () => {
  const previous = process.env.CHECKOUT_ENABLED;
  process.env.CHECKOUT_ENABLED = "true";
  const page = launchSeo("/register-a-company");
  assert.ok(page);
  const blob = `${page?.description}\n${page?.html}\n${JSON.stringify(page?.jsonLd)}`;
  assert.equal(/coming soon/i.test(blob), false);
  assert.equal(/once we open for orders/i.test(blob), false);
  assert.equal(/join the waitlist/i.test(blob), false);
  assert.match(blob, /R749/);
  if (previous === undefined) delete process.env.CHECKOUT_ENABLED;
  else process.env.CHECKOUT_ENABLED = previous;
});

test("gclid keeps its case and reaches the paid order", async () => {
  resetMemoryStore();
  assert.equal(cleanClickId("Cj0KCQjw_AbC"), "Cj0KCQjw_AbC");
  const captured = attributionFromSearch("?gclid=Cj0KCQjw_AbC&utm_source=google", "/register-a-company", "");
  assert.equal(captured.gclid, "Cj0KCQjw_AbC");
  const customerId = "11111111-1111-1111-1111-111111111111";
  await putCustomer({
    id: customerId,
    owner_sub: "email:ads@example.com",
    stage: "production",
    email: "ads@example.com",
    display_name: "Ads",
    ...captured,
  });
  const draftId = await createApplication(customerId);
  const orderId = await checkoutApplication(customerId, {
    id: draftId,
    customer_id: customerId,
    status: "draft",
    with_name: true,
    names: [],
    fallback: "",
    eligibility: {},
    company_details: {},
    data_version: 1,
  }, null, false, 0);
  const order = await getOrder(orderId);
  assert.equal(order?.gclid, "Cj0KCQjw_AbC");
  assert.equal(order?.utm_source, "google");
});

test("payment conversion fires only for a verified paid registration and only once", async () => {
  resetMemoryStore();
  const customerId = "22222222-2222-2222-2222-222222222222";
  const orderId = "33333333-3333-3333-3333-333333333333";
  await putCustomer({
    id: customerId,
    owner_sub: "email:pay@example.com",
    stage: "production",
    email: "pay@example.com",
    display_name: "Pay",
  });
  await putOrder({
    id: orderId,
    customer_id: customerId,
    kind: "registration",
    status: "awaiting_payment",
    with_name: true,
    amount_cents: 74900,
  });
  await putPayment({
    id: "44444444-4444-4444-4444-444444444444",
    order_id: orderId,
    provider: "paystack",
    provider_reference: "ord333",
    status: "pending",
    amount_cents: 74900,
  });
  const consent = { analytics: false, ads: true, personalization: false, decided: true };
  assert.equal(await verifiedPaidRegistration(orderId, customerId), null);
  assert.equal(await browserPaymentConversion(orderId, customerId, consent), null);

  await putOrder({
    id: orderId,
    customer_id: customerId,
    kind: "registration",
    status: "kyc_review",
    with_name: true,
    amount_cents: 92800,
  });
  await putPayment({
    id: "44444444-4444-4444-4444-444444444444",
    order_id: orderId,
    provider: "paystack",
    provider_reference: "ord333",
    status: "paid",
    amount_cents: 92800,
    customer_email: "pay@example.com",
  });
  const first = await browserPaymentConversion(orderId, customerId, consent);
  assert.equal(first?.transactionId, "ord333");
  assert.equal(first?.value, 749);
  assert.equal(first?.currency, "ZAR");
  const refresh = await browserPaymentConversion(orderId, customerId, consent);
  assert.equal(refresh, null);
  await recordOfflineConversion(orderId);
  await recordOfflineConversion(orderId);
});

test("a renewal order does not produce a registration payment conversion", async () => {
  resetMemoryStore();
  const customerId = "55555555-5555-5555-5555-555555555555";
  await putOrder({
    id: "66666666-6666-6666-6666-666666666666",
    customer_id: customerId,
    kind: "renewal",
    status: "paid",
    amount_cents: 89000,
  });
  await putPayment({
    id: "77777777-7777-7777-7777-777777777777",
    order_id: "66666666-6666-6666-6666-666666666666",
    provider: "paystack",
    provider_reference: "renew1",
    status: "paid",
    amount_cents: 89000,
  });
  assert.equal(await verifiedPaidRegistration("66666666-6666-6666-6666-666666666666", customerId), null);
});
