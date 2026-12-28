import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import {
  consumeMagicLink as consumeStoredMagicLink,
  deleteSession,
  getSessionEmail,
  putMagicLink,
  putSession,
} from "./data";
import { ttlAfter } from "./store";
import type { Attribution } from "./attribution";
import { attributionFields, sanitizeAttribution } from "./attribution";

export const sessionCookie = "propler_session";

function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function createMagicLink(email: string, attribution?: Attribution): Promise<string> {
  const token = newToken();
  await putMagicLink(hash(token), email, ttlAfter(20 * 60), attribution ? attributionFields(attribution) : {});
  return token;
}

export async function consumeMagicLink(token: string): Promise<{ email: string; attribution: Attribution } | null> {
  const consumed = await consumeStoredMagicLink(hash(token));
  if (!consumed?.email) return null;
  return { email: consumed.email, attribution: sanitizeAttribution(consumed.row) };
}

export async function createSession(email: string): Promise<string> {
  const token = newToken();
  await putSession(hash(token), email, ttlAfter(14 * 24 * 60 * 60));
  return token;
}

export async function sessionEmail(): Promise<string | null> {
  const token = (await cookies()).get(sessionCookie)?.value ?? "";
  if (!token) return null;
  return getSessionEmail(hash(token));
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value ?? "";
  if (token) await deleteSession(hash(token));
  jar.delete(sessionCookie);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  };
}
