import type { Metadata } from "next";
import { DraftBanner } from "@/components/Placeholder";
import { absoluteUrl } from "@/config/origin";

export const metadata: Metadata = {
  title: "Cookies",
  description: "Draft cookie notice.",
  alternates: { canonical: absoluteUrl("/legal/cookies") },
};

export default function CookiesPage() {
  return (
    <div className="wrap">
      <h1>Cookies</h1>
      <DraftBanner>Cookie notice draft.</DraftBanner>
      <p>This site does not load advertising cookies or a third-party chat widget. Sign-in for the account area is handled by the hosting platform.</p>
      <p>[PLACEHOLDER: confirm whether any operational cookie is set in production.]</p>
    </div>
  );
}
