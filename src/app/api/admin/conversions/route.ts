import { requireStaff } from "@/lib/admin";
import { offlineConversionCsv, pendingOfflineConversions } from "@/lib/conversions";

export async function GET() {
  const staff = await requireStaff();
  if (!staff) return new Response("Forbidden", { status: 403 });
  const csv = offlineConversionCsv(await pendingOfflineConversions());
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": "attachment; filename=offline-conversions.csv",
    },
  });
}
