import { recordConsentEvent } from "@/lib/consent";
import { csrfFailure } from "@/lib/csrf";
import { rateLimit } from "@/lib/rate-limit";
import { requireCustomer } from "@/lib/require-customer";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`consent:${ip}`, 20)) return Response.json({ ok: false }, { status: 429 });
  const body = (await request.json().catch(() => null)) as { purpose?: string; granted?: boolean } | null;
  const purpose = body?.purpose === "analytics" ? "analytics" : "";
  if (!purpose || typeof body?.granted !== "boolean") return Response.json({ ok: false }, { status: 400 });
  const session = await requireCustomer();
  await recordConsentEvent({
    customerId: session?.customer.id ?? null,
    subjectKey: session?.customer.id ?? `anon:${ip}`,
    purpose,
    granted: body.granted,
    source: "cookie-banner",
  });
  return Response.json({ ok: true });
}
