import { brand } from "@/config/brand";
import { isPrelaunch } from "@/config/launch";
import { navigation } from "@/config/navigation";
import { primaryCta } from "@/lib/cta";

export function SiteHeader() {
  const cta = primaryCta();
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <a className="brand" href="/">
          <img src={brand.logoPath} alt="" width="32" height="32" />
          <span className="wordmark">{brand.name}</span>
        </a>
        <nav className="nav nav-desktop" aria-label="Primary">
          {navigation.primary.map((item) => <a key={item.href} href={item.href} aria-label={item.ariaLabel}>{item.label}</a>)}
          <a href="/app">Log in</a>
          <a className="btn btn-primary" href={cta.href}>{cta.label}</a>
        </nav>
        <details className="menu">
          <summary>Menu</summary>
          <nav className="nav" aria-label="Primary">
            {navigation.primary.map((item) => <a key={item.href} href={item.href} aria-label={item.ariaLabel}>{item.label}</a>)}
            <a href="/app">Log in</a>
            <a href={brand.whatsappUrl}>{brand.whatsappLabel}</a>
            <a className="btn btn-primary" href={cta.href}>{cta.label}</a>
            {isPrelaunch() ? <a href="/app/register/new">Signed-in registration test</a> : null}
          </nav>
        </details>
      </div>
    </header>
  );
}
