import { catalogue } from "@/config/catalogue";
import { sql } from "./db";

/** Keep the database catalogue aligned with config. Config remains the source of truth. */
export async function syncCatalogue(): Promise<void> {
  for (const product of catalogue.products) {
    await sql(
      `insert into catalogue_products (code, name, kind, billing, price_cents, available, entitlements, queue_kinds, flow, marketing_path, summary)
       values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11)
       on conflict (code) do update set
         name = excluded.name,
         kind = excluded.kind,
         billing = excluded.billing,
         price_cents = excluded.price_cents,
         available = excluded.available,
         entitlements = excluded.entitlements,
         queue_kinds = excluded.queue_kinds,
         flow = excluded.flow,
         marketing_path = excluded.marketing_path,
         summary = excluded.summary`,
      [
        product.code,
        product.name,
        product.flow,
        product.billing,
        product.priceZar * 100,
        product.available,
        JSON.stringify(product.entitlements),
        JSON.stringify(product.queueKinds),
        product.flow,
        product.marketingPath,
        product.summary,
      ],
    );
  }
}
