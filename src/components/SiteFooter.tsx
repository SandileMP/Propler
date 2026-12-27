import { brand } from "@/config/brand";
import { navigation } from "@/config/navigation";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p className="footer-brand">
          <img src={brand.logoPath} alt="Propler" width="148" height="14" />
        </p>
        <nav className="footer-links" aria-label="Footer">
          {navigation.footer.map((item, index) => (
            <span key={item.href}>
              <a href={item.href} aria-label={"ariaLabel" in item ? item.ariaLabel : undefined}>{item.label}</a>
              {index < navigation.footer.length - 1 ? <span aria-hidden="true">·</span> : null}
            </span>
          ))}
        </nav>
        <p className="footer-legal">
          {brand.legalName} · Reg No {brand.registrationNumber} · VAT No {brand.vatNumber} · {brand.address} · {brand.supportEmail}. Private service, not affiliated with CIPC, BizPortal, SARS or National Treasury.
        </p>
        <p className="footer-legal">{brand.accreditationPlaceholder}</p>
      </div>
    </footer>
  );
}
