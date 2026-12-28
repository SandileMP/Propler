import { clearSession } from "@/lib/session";

export async function POST(request: Request) {
  await clearSession();
  return Response.redirect(new URL("/", request.url), 303);
}
