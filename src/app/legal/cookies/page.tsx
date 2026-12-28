import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { DraftBanner } from "@/components/Placeholder";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Cookies",
  description: "Draft cookie notice.",
  alternates: { canonical: absoluteUrl("/legal/cookies") },
};

export default function CookiesPage() {
  return (
    <div className="wrap">
      <H1>Cookies</H1>
      <DraftBanner>Cookie notice draft.</DraftBanner>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <p>This site does not load advertising cookies or a third-party chat widget. Sign-in for the account area is handled by the hosting platform.</p>
      <p>The cookie banner records an essential-only choice or an analytics choice. Analytics scripts stay off unless that choice is analytics and analytics is enabled in configuration.</p>
      <p>A first-party cookie, <code>propler_attr</code>, remembers the first page that brought you here for up to 30 days so a later waitlist, guide, or account sign-up can record that source. It is functional only and is not used for third-party advertising.</p>
    </div>
  );
}
