import assert from "node:assert/strict";
import test from "node:test";
import { SampleKycProvider } from "../src/lib/kyc/sample.ts";
import { isValidSaId } from "../src/lib/validation.ts";

test("accepts a synthetic SA ID with a valid checksum and rejects a bad one", () => {
  assert.equal(isValidSaId("8001015009087"), true);
  assert.equal(isValidSaId("8001015009088"), false);
});

test("sandbox KYC fails a bad checksum and sends a passing check to liveness review", async () => {
  const provider = new SampleKycProvider();
  const failed = await provider.verify({ fullName: "Sample Director", idKind: "sa_id", idNumber: "8001015009088" });
  assert.equal(failed.status, "failed");
  const passed = await provider.verify({ fullName: "Sample Director", idKind: "sa_id", idNumber: "8001015009087" });
  assert.equal(passed.status, "passed");
  const liveness = await provider.startLiveness({ fullName: "Sample Director", idKind: "sa_id", idNumber: "8001015009087" });
  assert.equal(liveness.status, "review");
});
