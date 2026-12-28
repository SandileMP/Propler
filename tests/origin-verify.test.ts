import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { middleware } from "../src/middleware.ts";

function request(path: string, header?: string): NextRequest {
  const headers = new Headers({ host: "propler.co.za" });
  if (header !== undefined) headers.set("x-origin-verify", header);
  return new NextRequest(`https://propler.co.za${path}`, { method: "POST", headers });
}

test("skips the origin check when ORIGIN_VERIFY_SECRET is unset", () => {
  const previous = process.env.ORIGIN_VERIFY_SECRET;
  delete process.env.ORIGIN_VERIFY_SECRET;
  try {
    const response = middleware(request("/api/paystack/webhook"));
    assert.notEqual(response.status, 403);
  } finally {
    if (previous === undefined) delete process.env.ORIGIN_VERIFY_SECRET;
    else process.env.ORIGIN_VERIFY_SECRET = previous;
  }
});

test("rejects API and page requests that lack the CloudFront origin header", () => {
  const previous = process.env.ORIGIN_VERIFY_SECRET;
  process.env.ORIGIN_VERIFY_SECRET = "origin-verify-fixture";
  try {
    assert.equal(middleware(request("/api/paystack/webhook")).status, 403);
    assert.equal(middleware(request("/api/health")).status, 403);
    assert.equal(middleware(request("/")).status, 403);
    assert.equal(middleware(request("/api/paystack/webhook", "wrong-secret")).status, 403);
  } finally {
    if (previous === undefined) delete process.env.ORIGIN_VERIFY_SECRET;
    else process.env.ORIGIN_VERIFY_SECRET = previous;
  }
});

test("allows requests whose x-origin-verify header matches ORIGIN_VERIFY_SECRET", () => {
  const previous = process.env.ORIGIN_VERIFY_SECRET;
  process.env.ORIGIN_VERIFY_SECRET = "origin-verify-fixture";
  try {
    const response = middleware(request("/api/paystack/webhook", "origin-verify-fixture"));
    assert.notEqual(response.status, 403);
  } finally {
    if (previous === undefined) delete process.env.ORIGIN_VERIFY_SECRET;
    else process.env.ORIGIN_VERIFY_SECRET = previous;
  }
});
