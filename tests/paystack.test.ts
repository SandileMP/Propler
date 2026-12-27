import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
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
  const db = new PGlite();
  await db.exec(`create table paystack_events (
    event_key text primary key,
    event_type text not null,
    reference text not null default '',
    processed_at timestamptz not null default now()
  )`);
  const key = paystackEventKey("charge.success", { id: 91, reference: "ordabc" });
  const first = await db.query(
    `insert into paystack_events (event_key, event_type, reference) values ($1, $2, $3)
     on conflict (event_key) do nothing returning event_key`,
    [key, "charge.success", "ordabc"],
  );
  const second = await db.query(
    `insert into paystack_events (event_key, event_type, reference) values ($1, $2, $3)
     on conflict (event_key) do nothing returning event_key`,
    [key, "charge.success", "ordabc"],
  );
  assert.equal(first.rows.length, 1);
  assert.equal(second.rows.length, 0);
  await db.close();
});

test("maps Paystack dunning states to a customer message", () => {
  assert.match(dunningMessage("past_due") ?? "", /Update the card/);
  assert.match(dunningMessage("cancel_at_period_end") ?? "", /end of the current period/);
  assert.equal(dunningMessage("active"), null);
});

test("claims a pending payment only once", async () => {
  const db = new PGlite();
  await db.exec(`create table payments (
    id text primary key,
    status text not null
  )`);
  await db.query("insert into payments (id, status) values ('pay-1', 'pending')");
  const first = await db.query("update payments set status = 'paid' where id = 'pay-1' and status = 'pending' returning id");
  const second = await db.query("update payments set status = 'paid' where id = 'pay-1' and status = 'pending' returning id");
  assert.equal(first.rows.length, 1);
  assert.equal(second.rows.length, 0);
  await db.close();
});
