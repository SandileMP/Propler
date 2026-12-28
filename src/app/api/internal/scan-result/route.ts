import { getDocument, putDocument } from "@/lib/data";

export async function POST(request: Request) {
  const expected = process.env.SCAN_JOB_SECRET?.trim() ?? "";
  const given = request.headers.get("x-scan-secret") ?? "";
  if (!expected || given !== expected) return new Response("Forbidden", { status: 403 });
  const body = (await request.json().catch(() => null)) as { documentId?: string; status?: string; detail?: string } | null;
  const status = body?.status === "clean" || body?.status === "infected" ? body.status : "";
  if (!body?.documentId || !status) return new Response("Bad request", { status: 400 });
  const document = await getDocument(body.documentId);
  if (document) {
    await putDocument({
      ...document,
      id: body.documentId,
      scan_status: status,
      scan_detail: String(body.detail ?? "GuardDuty Malware Protection for S3").slice(0, 300),
    });
  }
  return Response.json({ ok: true });
}
