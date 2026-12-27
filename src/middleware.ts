import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { brand } from "@/config/brand";

const privatePrefixes = ["/app", "/admin", "/ops", "/start", "/login", "/waitlist", "/invite", "/api"];

export function middleware(request: NextRequest) {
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

  const response = NextResponse.next();
  if (privatePrefixes.some((prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.svg|icon.svg|og.png|grid.svg|apple-touch-icon.png|fonts/).*)"],
};
