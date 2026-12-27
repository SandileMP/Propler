import { csrfFailure } from "@/lib/csrf";
import { log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (process.env.ERROR_CAPTURE !== "1" && process.env.NEXT_PUBLIC_ERROR_CAPTURE !== "1") {
    return new Response("Not found", { status: 404 });
  }
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`client-error:${ip}`, 20)) return new Response("Too many requests", { status: 429 });
  const body = (await request.json().catch(() => null)) as { message?: string } | null;
  const message = String(body?.message ?? "").slice(0, 300);
  log.error("client error", { message });
  const sentry = process.env.SENTRY_DSN?.trim();
  if (sentry) {
    log.info("sentry adapter skipped payload", { configured: true });
  }
  return Response.json({ ok: true });
}
