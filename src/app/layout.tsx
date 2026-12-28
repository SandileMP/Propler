import type { Metadata } from "next";
import { brand, brandCssVariables } from "@/config/brand";
import { siteOrigin } from "@/config/origin";
import { AdsDebug } from "@/components/AdsDebug";
import { AttributionCapture } from "@/components/AttributionCapture";
import { ClientErrors } from "@/components/ClientErrors";
import { CookieConsent } from "@/components/CookieConsent";
import { GoogleAdsTag } from "@/components/GoogleAdsTag";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: brand.name,
    template: `%s | ${brand.name}`,
  },
  description: brand.tagline,
  icons: { icon: brand.iconPath, apple: "/apple-touch-icon.png" },
  openGraph: { siteName: brand.name, locale: "en_ZA" },
  twitter: { card: "summary" },
  robots: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large" },
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <head>
        <link rel="preload" href="/fonts/inter-regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <style>{`:root{${brandCssVariables()}}`}</style>
        <GoogleAdsTag />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <AttributionCapture />
        <CookieConsent />
        <AdsDebug />
        <ClientErrors />
      </body>
    </html>
  );
}
