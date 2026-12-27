import { pricing, tierHas, type SubscriptionTier } from "@/config/pricing";
import { sqlOne } from "./db";

export type ActiveSubscription = {
  id: string;
  tier: SubscriptionTier;
  status: string;
  price_cents: number;
};

export async function activeSubscription(companyId: string): Promise<ActiveSubscription | null> {
  const row = await sqlOne<ActiveSubscription>(
    `select id, tier, status, price_cents from subscriptions
     where company_id = $1 and status in ('active', 'cancel_at_period_end', 'past_due')
     order by created_at desc limit 1`,
    [companyId],
  );
  if (!row) return null;
  const tier: SubscriptionTier = row.tier === "plus" ? "plus" : "base";
  return { ...row, tier };
}

export function entitlementsFor(tier: SubscriptionTier): readonly string[] {
  return pricing.tiers[tier].entitlements;
}

export async function companyHasEntitlement(companyId: string, entitlement: string): Promise<boolean> {
  const sub = await activeSubscription(companyId);
  if (!sub || sub.status === "past_due") return false;
  return tierHas(sub.tier, entitlement);
}
