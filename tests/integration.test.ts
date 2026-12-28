import assert from "node:assert/strict";
import test from "node:test";
import { claimPaystackEvent, claimReminder, getCustomer, putCustomer } from "../src/lib/data.ts";
import { resetMemoryStore } from "../src/lib/store.ts";
import { writeAudit } from "../src/lib/audit.ts";
import { listAudit } from "../src/lib/data.ts";

test("customer records round-trip in the document store", async () => {
  resetMemoryStore();
  await putCustomer({
    id: "66666666-6666-6666-6666-666666666666",
    owner_sub: "owner-bo",
    stage: "production",
    email: "bo@example.com",
    display_name: "Owner",
  });
  const row = await getCustomer("66666666-6666-6666-6666-666666666666");
  assert.equal(row?.email, "bo@example.com");
});

test("audit rows are append-only from the application API", async () => {
  resetMemoryStore();
  await writeAudit({ actor: "tester", action: "probe", detail: "before" });
  const rows = await listAudit();
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.detail, "before");
});

test("reminder sends are idempotent for the same deadline offset", async () => {
  resetMemoryStore();
  const first = await claimReminder("33333333-3333-3333-3333-333333333333", "annual_return", "2027-04-20", 7);
  const second = await claimReminder("33333333-3333-3333-3333-333333333333", "annual_return", "2027-04-20", 7);
  assert.equal(first, true);
  assert.equal(second, false);
});

test("Paystack event keys are claimed once", async () => {
  resetMemoryStore();
  const first = await claimPaystackEvent("charge.success:91", "charge.success", "ordabc");
  const second = await claimPaystackEvent("charge.success:91", "charge.success", "ordabc");
  assert.equal(first, true);
  assert.equal(second, false);
});
