import { brand } from "@/config/brand";
import { navigation } from "@/config/navigation";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <p>{brand.name} is operated by {brand.legalName}, {brand.address}, {brand.supportEmail}. Private service, not affiliated with CIPC, BizPortal, SARS or National Treasury.</p>
          <p className="small">{brand.accreditationPlaceholder}</p>
        </div>
        <nav className="stack" aria-label="Footer">
          {navigation.footer.map((item) => <a key={item.href} href={item.href} aria-label={"ariaLabel" in item ? item.ariaLabel : undefined}>{item.label}</a>)}
        </nav>
      </div>
    </footer>
  );
}
