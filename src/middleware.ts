import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { brand } from "@/config/brand";
import { attributionCookie, attributionFromSearch, encodeAttributionCookie, sanitizeAttribution } from "@/lib/attribution";
import { consentFromCookieHeader, consentStateLabel } from "@/lib/consent-choice";
import { rateLimit } from "@/lib/rate-limit";

const privatePrefixes = ["/app", "/admin", "/ops", "/start", "/login", "/invite", "/api"];

/** Reject direct Function URL calls when CloudFront is expected to send the origin header. */
export function originVerifyFailure(request: NextRequest): NextResponse | null {
  const expected = process.env.ORIGIN_VERIFY_SECRET?.trim() ?? "";
  if (!expected) return null;
  const given = request.headers.get("x-origin-verify") ?? "";
  if (secretsEqual(given, expected)) return null;
  return new NextResponse("Forbidden", { status: 403 });
}

function secretsEqual(given: string, expected: string): boolean {
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export function middleware(request: NextRequest) {
  const blocked = originVerifyFailure(request);
  if (blocked) return blocked;
  const host = request.headers.get("host")?.split(":")[0] ?? "";
  const url = request.nextUrl;
  if (host === `www.${brand.domain}`) {
    return NextResponse.redirect(`https://${brand.domain}${url.pathname}${url.search}`, 301);
  }
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    const dest = new URL(request.url);
    dest.pathname = url.pathname.replace(/\/+$/, "") || "/";
    return NextResponse.redirect(dest, 301);
  }
  if (url.pathname !== url.pathname.toLowerCase()) {
    const dest = new URL(request.url);
    dest.pathname = url.pathname.toLowerCase();
    return NextResponse.redirect(dest, 301);
  }

  if (url.pathname.startsWith("/api/") && request.method !== "GET" && request.method !== "HEAD") {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!rateLimit(`api:${ip}`, 60)) return new NextResponse("Too many requests", { status: 429 });
  }
  const response = NextResponse.next();
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: https://www.google.com https://www.google.co.za https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.googletagmanager.com https://pagead2.googlesyndication.com https://www.googlesyndication.com; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://js.paystack.co https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com; connect-src 'self' https://api.paystack.co https://checkout.paystack.com https://www.google.com https://www.google.co.za https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.googletagmanager.com https://region1.google-analytics.com https://pagead2.googlesyndication.com https://www.googlesyndication.com https://ad.doubleclick.net; frame-src https://checkout.paystack.com https://js.paystack.co https://td.doubleclick.net https://www.googletagmanager.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://checkout.paystack.com",
  );
  if (privatePrefixes.some((prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return withFirstTouchCookie(request, response);
}

/** First-party functional cookie. Set once, then left unchanged on later page views. */
function withFirstTouchCookie(request: NextRequest, response: NextResponse): NextResponse {
  if (request.method !== "GET" && request.method !== "HEAD") return response;
  if (request.nextUrl.pathname.startsWith("/api/")) return response;
  if (request.cookies.get(attributionCookie)?.value) return response;
  const choice = consentFromCookieHeader(request.headers.get("cookie"));
  const captured = sanitizeAttribution({
    ...attributionFromSearch(
      request.nextUrl.search,
      request.nextUrl.pathname,
      request.headers.get("referer") ?? "",
    ),
    consent_state: choice.decided ? consentStateLabel(choice) : "denied",
  });
  response.cookies.set(attributionCookie, encodeAttributionCookie(captured), {
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: false,
  });
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.svg|icon.svg|og.png|grid.svg|apple-touch-icon.png|fonts/).*)"],
};
