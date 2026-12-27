import { brand } from "@/config/brand";
import { checkoutEnabled, comingSoonNotice } from "@/config/launch";

export function ComingSoonNotice() {
  if (checkoutEnabled()) return null;
  return <p className="note">{comingSoonNotice(brand.name)}</p>;
}
