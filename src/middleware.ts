import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const privatePrefixes = ["/app", "/admin", "/ops", "/start", "/login", "/waitlist", "/invite", "/api"];

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  if (privatePrefixes.some((prefix) => request.nextUrl.pathname === prefix || request.nextUrl.pathname.startsWith(`${prefix}/`))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: ["/app/:path*", "/admin/:path*", "/ops/:path*", "/start/:path*", "/invite/:path*", "/login", "/waitlist", "/api/:path*", "/app", "/admin", "/ops", "/start"],
};
