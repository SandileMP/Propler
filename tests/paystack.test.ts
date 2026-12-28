import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { dunningMessage } from "../src/lib/payments/dunning.ts";
import { applyLifecycle, chargeMatchesOrder, claimEvent, entitlementReady, paystackEventKey } from "../src/lib/payments/idempotency.ts";
import { paystackSignature, verifyPaystackSignature } from "../src/lib/payments/signature.ts";

const secret = "sk_test_signature_fixture";
const body = JSON.stringify({
  event: "charge.success",
  data: { id: 91, reference: "ordabc", amount: 74900, currency: "ZAR", status: "success" },
});

test("accepts a Paystack HMAC SHA512 signature of the raw body", () => {
  const signature = paystackSignature(body, secret);
  assert.equal(signature, createHmac("sha512", secret).update(body).digest("hex"));
  assert.equal(verifyPaystackSignature(body, signature, secret), true);
});

test("rejects a tampered body, wrong secret, and malformed signature", () => {
  const signature = paystackSignature(body, secret);
  assert.equal(verifyPaystackSignature(body.replace("74900", "100"), signature, secret), false);
  assert.equal(verifyPaystackSignature(body, signature, "sk_test_other"), false);
  assert.equal(verifyPaystackSignature(body, "not-a-signature", secret), false);
  assert.equal(verifyPaystackSignature(body, signature.slice(0, 64), secret), false);
});

test("dedupes webhook events and ignores a repeated claim", () => {
  const seen = new Set<string>();
  const key = paystackEventKey("charge.success", { id: 91, reference: "ordabc" });
  assert.equal(key, "charge.success:91");
  assert.equal(claimEvent(seen, key), true);
  assert.equal(claimEvent(seen, key), false);
});

test("does not treat a callback amount or currency mismatch as paid", () => {
  assert.equal(chargeMatchesOrder({ status: "success", amountCents: 74900, currency: "ZAR", expectedAmountCents: 74900 }), true);
  assert.equal(chargeMatchesOrder({ status: "success", amountCents: 74900, currency: "NGN", expectedAmountCents: 74900 }), false);
  assert.equal(chargeMatchesOrder({ status: "success", amountCents: 100, currency: "ZAR", expectedAmountCents: 74900 }), false);
  assert.equal(entitlementReady("pending"), false);
  assert.equal(entitlementReady("paid"), true);
});

test("keeps a cancelled subscription cancelled when a success event arrives late", () => {
  assert.equal(applyLifecycle("active", "invoice.payment_failed"), "past_due");
  assert.equal(applyLifecycle("past_due", "charge.success"), "active");
  assert.equal(applyLifecycle("active", "subscription.not_renew"), "cancel_at_period_end");
  assert.equal(applyLifecycle("cancel_at_period_end", "subscription.disable"), "cancelled");
  assert.equal(applyLifecycle("cancelled", "charge.success"), "cancelled");
  assert.equal(applyLifecycle("pending", "subscription.create"), "active");
});

test("stores each Paystack event key once", async () => {
  const { claimPaystackEvent } = await import("../src/lib/data.ts");
  const { resetMemoryStore } = await import("../src/lib/store.ts");
  resetMemoryStore();
  const key = paystackEventKey("charge.success", { id: 91, reference: "ordabc" });
  assert.equal(await claimPaystackEvent(key, "charge.success", "ordabc"), true);
  assert.equal(await claimPaystackEvent(key, "charge.success", "ordabc"), false);
});

test("maps Paystack dunning states to a customer message", () => {
  assert.match(dunningMessage("past_due") ?? "", /Update the card/);
  assert.match(dunningMessage("cancel_at_period_end") ?? "", /end of the current period/);
  assert.equal(dunningMessage("active"), null);
});

test("claims a pending payment only once", async () => {
  const { claimPaymentPaid, putPayment } = await import("../src/lib/data.ts");
  const { resetMemoryStore } = await import("../src/lib/store.ts");
  resetMemoryStore();
  await putPayment({
    id: "pay-1",
    order_id: "ord-1",
    provider: "paystack",
    provider_reference: "ordabc",
    status: "pending",
    amount_cents: 74900,
  });
  assert.equal(await claimPaymentPaid("pay-1", { raw_event_key: "evt-1" }), true);
  assert.equal(await claimPaymentPaid("pay-1", { raw_event_key: "evt-1" }), false);
});
