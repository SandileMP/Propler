import { brand } from "@/config/brand";
import { pricing } from "@/config/pricing";
import { getPlan, putPlan } from "@/lib/data";
import type { CheckoutSession, PaymentIntent, PaymentProvider, PaymentResult } from "./provider";

const API = "https://api.paystack.co";

export function paystackSecret(): string {
  return process.env.PAYSTACK_SECRET_KEY?.trim() ?? "";
}

export function paystackPublicKey(): string {
  return process.env.PAYSTACK_PUBLIC_KEY?.trim() ?? "";
}

function keyPair(secretPrefix: string, publicPrefix: string): boolean {
  return paystackSecret().startsWith(secretPrefix) && paystackPublicKey().startsWith(publicPrefix);
}

/** Test keys locally. Live keys are accepted when checkout is enabled. */
export function paystackConfigured(): boolean {
  if (keyPair("sk_test_", "pk_test_")) return true;
  return keyPair("sk_live_", "pk_live_");
}

export function paystackLive(): boolean {
  return keyPair("sk_live_", "pk_live_");
}

async function paystackFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const secret = paystackSecret();
  if (!secret) throw new Error("Paystack secret key is not set.");
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const body = (await response.json()) as { status?: boolean; message?: string; data?: T };
  if (!response.ok || body.status === false || body.data === undefined) {
    throw new Error(body.message || `Paystack request failed: ${path}`);
  }
  return body.data;
}

export class PaystackPaymentProvider implements PaymentProvider {
  readonly name = "paystack";

  async createCheckout(intent: PaymentIntent): Promise<CheckoutSession> {
    const reference = intent.reference || `ord${intent.orderId.replace(/-/g, "")}`;
    const data = await paystackFetch<{ authorization_url: string; access_code: string; reference: string }>(
      "/transaction/initialize",
      {
        method: "POST",
        body: JSON.stringify({
          email: intent.email || "tester@example.com",
          amount: String(intent.amountCents),
          currency: "ZAR",
          reference,
          callback_url: intent.callbackUrl,
          ...(intent.planCode ? { plan: intent.planCode } : {}),
          metadata: intent.metadata ?? { order_id: intent.orderId },
        }),
      },
    );
    return {
      reference: data.reference || reference,
      redirectPath: data.authorization_url,
      authorizationUrl: data.authorization_url,
      accessCode: data.access_code,
    };
  }

  async verify(reference: string, expectedAmountCents: number): Promise<PaymentResult> {
    const data = await paystackFetch<{
      status: string;
      reference: string;
      amount: number;
      currency: string;
      authorization?: { authorization_code?: string; reusable?: boolean };
      customer?: { email?: string };
    }>(`/transaction/verify/${encodeURIComponent(reference)}`);
    const paid =
      data.status === "success" &&
      data.currency === "ZAR" &&
      data.amount === expectedAmountCents &&
      data.reference === reference;
    return {
      provider: this.name,
      reference: data.reference,
      status: paid ? "paid" : data.status === "failed" ? "failed" : "pending",
      eventKey: `paystack-${data.reference}-${data.amount}-${data.status}`,
      authorizationCode: data.authorization?.authorization_code,
      customerEmail: data.customer?.email,
    };
  }
}

type PlanSpec = {
  code: string;
  name: string;
  amountCents: number;
  interval: "annually" | "monthly";
};

export function planSpecs(): PlanSpec[] {
  return [
    { code: "base", name: `${brand.name} Base`, amountCents: pricing.tiers.base.annualZar * 100, interval: "annually" },
    { code: "plus", name: `${brand.name} Plus`, amountCents: pricing.tiers.plus.annualZar * 100, interval: "annually" },
    { code: "domain", name: `${brand.name} .co.za domain`, amountCents: pricing.email.domainAnnualZar * 100, interval: "annually" },
    { code: "email", name: `${brand.name} business email`, amountCents: pricing.email.perUserMonthlyZar * 100, interval: "monthly" },
  ];
}

export async function syncPaystackPlans(): Promise<void> {
  if (!paystackConfigured()) return;
  for (const spec of planSpecs()) {
    const existing = await getPlan(spec.code);
    if (!existing) {
      let created: { plan_code: string };
      try {
        created = await paystackFetch<{ plan_code: string }>("/plan", {
          method: "POST",
          body: JSON.stringify({
            name: spec.name,
            amount: spec.amountCents,
            interval: spec.interval,
            currency: "ZAR",
            description: `${spec.name} from the price catalogue`,
          }),
        });
      } catch {
        const listed = await paystackFetch<Array<{ name: string; plan_code: string; amount: number; interval: string }>>("/plan");
        const match = listed.find((plan) => plan.name === spec.name && plan.amount === spec.amountCents && plan.interval === spec.interval);
        if (!match) throw new Error(`Paystack plan ${spec.code} could not be created or matched.`);
        created = { plan_code: match.plan_code };
      }
      await putPlan({
        id: spec.code,
        code: spec.code,
        plan_code: created.plan_code,
        amount_cents: spec.amountCents,
        interval: spec.interval,
      });
      continue;
    }
    if (Number(existing.amount_cents) !== spec.amountCents || existing.interval !== spec.interval) {
      await paystackFetch(`/plan/${encodeURIComponent(String(existing.plan_code))}`, {
        method: "PUT",
        body: JSON.stringify({
          name: spec.name,
          amount: spec.amountCents,
          interval: spec.interval,
          currency: "ZAR",
          update_existing_subscriptions: false,
        }),
      });
      await putPlan({
        ...existing,
        id: spec.code,
        code: spec.code,
        amount_cents: spec.amountCents,
        interval: spec.interval,
      });
    }
  }
}

export async function planCode(code: string): Promise<string | null> {
  const row = await getPlan(code);
  return row?.plan_code ? String(row.plan_code) : null;
}

export async function createPaystackSubscription(input: {
  email: string;
  planCode: string;
  authorization: string;
  startDate: string;
  quantity: number;
}): Promise<{ subscriptionCode: string; emailToken: string }> {
  const body: Record<string, string | number> = {
    customer: input.email,
    plan: input.planCode,
    authorization: input.authorization,
    start_date: input.startDate,
  };
  if (input.quantity > 1) body.quantity = input.quantity;
  const data = await paystackFetch<{ subscription_code: string; email_token: string }>("/subscription", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return { subscriptionCode: data.subscription_code, emailToken: data.email_token };
}

export async function disablePaystackSubscription(code: string, token: string): Promise<void> {
  if (!code || !token || !paystackConfigured()) return;
  await paystackFetch("/subscription/disable", {
    method: "POST",
    body: JSON.stringify({ code, token }),
  });
}

/** Paystack-hosted link where the customer can update the card on a subscription. */
export async function paystackManageLink(code: string): Promise<string | null> {
  if (!code || !paystackConfigured()) return null;
  const data = await paystackFetch<{ link: string }>(`/subscription/${encodeURIComponent(code)}/manage/link`);
  return data.link || null;
}

export function nextPeriodStart(interval: "annually" | "monthly", from = new Date()): string {
  const next = new Date(from);
  if (interval === "monthly") next.setUTCMonth(next.getUTCMonth() + 1);
  else next.setUTCFullYear(next.getUTCFullYear() + 1);
  return next.toISOString();
}
