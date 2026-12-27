import { requireCustomer } from "@/lib/require-customer";
import { sqlOne } from "@/lib/db";
import { canOperate, roleFor } from "@/lib/roles";
import { getViewer } from "@/lib/auth";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const viewer = await getViewer();
  const doc = await sqlOne<{ filename: string; mime: string; content: Buffer; customer_id: string }>(
    "select filename, mime, content, customer_id from documents where id = $1",
    [id],
  );
  if (!doc) return new Response("Not found", { status: 404 });
  const session = await requireCustomer();
  const staff = canOperate(roleFor(viewer));
  if (!staff && (!session || session.customer.id !== doc.customer_id)) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(new Uint8Array(doc.content), {
    headers: {
      "content-type": doc.mime,
      "content-disposition": `attachment; filename="${doc.filename.replace(/"/g, "")}"`,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
