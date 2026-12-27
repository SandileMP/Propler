import assert from "node:assert/strict";
import test from "node:test";
import { documentObjectKey } from "../src/lib/documents/keys.ts";

test("builds a customer-scoped object key and strips unsafe filename characters", () => {
  assert.equal(
    documentObjectKey("cust-1", "doc-1", "../ID copy (final).pdf"),
    "customers/cust-1/doc-1/_ID_copy_final_.pdf",
  );
});
