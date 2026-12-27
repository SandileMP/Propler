import { requireCustomer } from "@/lib/require-customer";
import { loadDocument, readDocumentBytes } from "@/lib/documents/store";
import { canOperate, roleFor } from "@/lib/roles";
import { getViewer } from "@/lib/auth";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const doc = await loadDocument(id);
  if (!doc || doc.upload_status !== "ready" || doc.scan_status !== "clean") return new Response("Not found", { status: 404 });
  const viewer = await getViewer();
  const session = await requireCustomer();
  const staff = canOperate(roleFor(viewer));
  if (!staff && (!session || session.customer.id !== doc.customer_id)) {
    return new Response("Not found", { status: 404 });
  }
  const bytes = await readDocumentBytes(doc);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": doc.mime,
      "content-disposition": `attachment; filename="${doc.filename.replace(/"/g, "")}"`,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
