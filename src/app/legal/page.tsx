import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";
import { Nap } from "@/components/Nap";
export const metadata: Metadata = { title: "Legal", alternates: { canonical: absoluteUrl("/legal") } };
export default function LegalIndexPage() {
  return (
    <div className="wrap">
      <H1>Legal</H1>
      <p>{brand.legalName}, Reg No {brand.registrationNumber}, VAT No {brand.vatNumber}.</p>
      <Nap />
      <ul>
        <li><a href="/privacy">Privacy notice</a></li>
        <li><a href="/terms">Terms</a></li>
        <li><a href="/refunds">Refunds</a></li>
        <li><a href="/paia">PAIA</a></li>
        <li><a href="/ecta">ECTA disclosures</a></li>
        <li><a href="/legal/cookies">Cookies</a></li>
      </ul>
    </div>
  );
}
