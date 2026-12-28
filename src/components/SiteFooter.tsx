import { brand } from "@/config/brand";
import { checkoutEnabled } from "@/config/launch";
import { navigation } from "@/config/navigation";
import { Nap } from "@/components/Nap";

export function SiteFooter() {
  const links = navigation.footer.filter((item) => !(checkoutEnabled() && item.href === "/waitlist"));
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p className="footer-brand">
          <img src={brand.logoPath} alt="Propler" width="148" height="14" />
        </p>
        <p>PROPLER. · Start · Run · Grow · Stay compliant</p>
        <nav className="footer-links" aria-label="Footer">
          {links.map((item, index) => (
            <span key={item.href}>
              <a href={item.href} aria-label={"ariaLabel" in item ? item.ariaLabel : undefined}>{item.label}</a>
              {index < links.length - 1 ? <span aria-hidden="true">·</span> : null}
            </span>
          ))}
        </nav>
        <Nap />
        <p className="footer-legal">
          Operated by {brand.legalName}, Reg No {brand.registrationNumber}. Private service, not affiliated with CIPC or SARS.
          {" "}<a href="/cookie-choices">Cookie choices</a>
        </p>
      </div>
    </footer>
  );
}
