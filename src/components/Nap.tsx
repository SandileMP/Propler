import { brand } from "@/config/brand";

/** Public name, address, phone and support email. Values come from brand config. */
export function Nap() {
  return (
    <address className="nap">
      <p>{brand.legalName}</p>
      <p>{brand.address}</p>
      <p>
        Phone: <a href={`tel:${brand.phoneE164}`}>{brand.phone}</a>
      </p>
      <p>
        <a href={brand.whatsappUrl}>{brand.whatsappLabel}</a>
      </p>
      <p>
        Email: <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>
      </p>
    </address>
  );
}
