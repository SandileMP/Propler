import { cookies } from "next/headers";
import { consumeMagicLink, createSession, sessionCookie, sessionCookieOptions } from "@/lib/session";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const email = token ? await consumeMagicLink(token) : null;
  if (!email) return Response.redirect(new URL("/login?error=That+sign-in+link+is+invalid+or+has+expired.", request.url), 303);
  const session = await createSession(email);
  (await cookies()).set(sessionCookie, session, sessionCookieOptions());
  return Response.redirect(new URL("/app", request.url), 303);
}
