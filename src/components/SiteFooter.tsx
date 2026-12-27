import { brand } from "@/config/brand";
import { navigation } from "@/config/navigation";
import { Nap } from "@/components/Nap";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p className="footer-brand">
          <img src={brand.logoPath} alt="Propler" width="148" height="14" />
        </p>
        <p>PROPLER. · Start · Run · Grow · Stay compliant</p>
        <nav className="footer-links" aria-label="Footer">
          {navigation.footer.map((item, index) => (
            <span key={item.href}>
              <a href={item.href} aria-label={"ariaLabel" in item ? item.ariaLabel : undefined}>{item.label}</a>
              {index < navigation.footer.length - 1 ? <span aria-hidden="true">·</span> : null}
            </span>
          ))}
        </nav>
        <Nap />
        <p className="footer-legal">
          Operated by {brand.legalName}, Reg No {brand.registrationNumber}. Private service, not affiliated with CIPC or SARS.
        </p>
      </div>
    </footer>
  );
}
