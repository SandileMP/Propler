import { pricing, tierHas, type SubscriptionTier } from "@/config/pricing";
import { listSubscriptionsByCompany } from "./data";

export type ActiveSubscription = {
  id: string;
  tier: SubscriptionTier;
  status: string;
  price_cents: number;
};

export async function activeSubscription(companyId: string): Promise<ActiveSubscription | null> {
  const rows = await listSubscriptionsByCompany(companyId);
  const row = rows.find((item) => ["active", "cancel_at_period_end", "past_due"].includes(String(item.status)));
  if (!row) return null;
  const tier: SubscriptionTier = row.tier === "plus" ? "plus" : "base";
  return { id: String(row.id), tier, status: String(row.status), price_cents: Number(row.price_cents ?? 0) };
}

export function entitlementsFor(tier: SubscriptionTier): readonly string[] {
  return pricing.tiers[tier].entitlements;
}

export async function companyHasEntitlement(companyId: string, entitlement: string): Promise<boolean> {
  const sub = await activeSubscription(companyId);
  if (!sub || sub.status === "past_due") return false;
  return tierHas(sub.tier, entitlement);
}
