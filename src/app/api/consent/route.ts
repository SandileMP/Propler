import { recordConsentEvent } from "@/lib/consent";
import { csrfFailure } from "@/lib/csrf";
import { rateLimit } from "@/lib/rate-limit";
import { requireCustomer } from "@/lib/require-customer";

export async function POST(request: Request) {
  const blocked = csrfFailure(request);
  if (blocked) return blocked;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`consent:${ip}`, 20)) return Response.json({ ok: false }, { status: 429 });
  const body = (await request.json().catch(() => null)) as {
    purpose?: string;
    granted?: boolean;
    purposes?: { analytics?: boolean; advertising?: boolean; ad_personalization?: boolean };
  } | null;
  const session = await requireCustomer();
  const subjectKey = session?.customer.id ?? `anon:${ip}`;
  if (body?.purposes) {
    const entries = [
      ["analytics", body.purposes.analytics === true],
      ["advertising", body.purposes.advertising === true],
      ["ad_personalization", body.purposes.advertising === true && body.purposes.ad_personalization === true],
    ] as const;
    for (const [purpose, granted] of entries) {
      await recordConsentEvent({
        customerId: session?.customer.id ?? null,
        subjectKey,
        purpose,
        granted,
        source: "cookie-banner",
      });
    }
    return Response.json({ ok: true });
  }
  const purpose = body?.purpose === "analytics" ? "analytics" : "";
  if (!purpose || typeof body?.granted !== "boolean") return Response.json({ ok: false }, { status: 400 });
  await recordConsentEvent({
    customerId: session?.customer.id ?? null,
    subjectKey,
    purpose,
    granted: body.granted,
    source: "cookie-banner",
  });
  return Response.json({ ok: true });
}
