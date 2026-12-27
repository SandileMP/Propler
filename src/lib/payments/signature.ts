import { createHmac, timingSafeEqual } from "node:crypto";

/** HMAC SHA512 of the raw webhook body, keyed with the Paystack secret key. */
export function paystackSignature(rawBody: string, secret: string): string {
  return createHmac("sha512", secret).update(rawBody).digest("hex");
}

export function verifyPaystackSignature(rawBody: string, signature: string, secret: string): boolean {
  if (!secret || !/^[0-9a-f]{128}$/.test(signature)) return false;
  const expected = paystackSignature(rawBody, secret);
  const left = Buffer.from(signature, "hex");
  const right = Buffer.from(expected, "hex");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
