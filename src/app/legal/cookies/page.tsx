import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { googleAdsEnabled } from "@/config/ads";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cookies",
  description: "Cookie notice for Propler.",
  alternates: { canonical: absoluteUrl("/legal/cookies") },
};

export default function CookiesPage() {
  const ads = googleAdsEnabled();
  return (
    <div className="wrap">
      <H1>Cookies</H1>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <p>Sign-in uses a first-party session cookie. A first-party cookie, <code>propler_attr</code>, remembers the first page that brought you here for up to 30 days so a later waitlist, guide, or account sign-up can record that source, including a Google click identifier when the landing link had one.</p>
      <p>The cookie banner records analytics, advertising measurement and ad personalisation as separate choices. Analytics stay off unless you allow them. Change these choices later from <a href="/cookie-choices">cookie choices</a>.</p>
      {ads ? (
        <p>Advertising measurement uses Google Consent Mode. Ad storage, ad user data, ad personalisation and analytics storage start denied and update only after you choose. Google scripts load only after the advertising tag is enabled in configuration, and they respect the choice you saved.</p>
      ) : (
        <p>This site does not load advertising cookies or a third-party chat widget while advertising measurement is switched off.</p>
      )}
    </div>
  );
}
