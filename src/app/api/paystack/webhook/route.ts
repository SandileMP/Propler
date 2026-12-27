import { handlePaystackWebhook } from "@/lib/payments/events";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";
  return handlePaystackWebhook(rawBody, signature);
}
