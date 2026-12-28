import { cookies } from "next/headers";
import { consumeMagicLink, createSession, sessionCookie, sessionCookieOptions } from "@/lib/session";
import { rememberSignupAttribution } from "@/lib/signup-attribution";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const consumed = token ? await consumeMagicLink(token) : null;
  if (!consumed) return Response.redirect(new URL("/login?error=That+sign-in+link+is+invalid+or+has+expired.", request.url), 303);
  await rememberSignupAttribution(consumed.email, consumed.attribution);
  const session = await createSession(consumed.email);
  (await cookies()).set(sessionCookie, session, sessionCookieOptions());
  return Response.redirect(new URL("/app", request.url), 303);
}
