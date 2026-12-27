import { brand } from "@/config/brand";
import { navigation } from "@/config/navigation";
import { primaryCta } from "@/lib/cta";

export function SiteHeader() {
  const cta = primaryCta();
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <a className="brand" href="/" aria-label="Propler home">
          <img src={brand.logoPath} alt="Propler" width="148" height="14" />
        </a>
        <nav className="nav nav-desktop" aria-label="Primary">
          {navigation.primary.map((item) => <a key={item.href} href={item.href} aria-label={item.ariaLabel}>{item.label}</a>)}
          <a className="btn btn-primary" href={cta.href}>{cta.label}</a>
        </nav>
        <details className="menu">
          <summary>Menu</summary>
          <nav className="nav" aria-label="Primary">
            {navigation.primary.map((item) => <a key={item.href} href={item.href} aria-label={item.ariaLabel}>{item.label}</a>)}
            <a href={brand.whatsappUrl}>{brand.whatsappLabel}</a>
            <a className="btn btn-primary" href={cta.href}>{cta.label}</a>
          </nav>
        </details>
      </div>
    </header>
  );
}
