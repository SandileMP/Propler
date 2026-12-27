import type { Metadata } from "next";
import { absoluteUrl } from "@/config/origin";
export const metadata: Metadata = { title: "Legal", alternates: { canonical: absoluteUrl("/legal") } };
export default function LegalIndexPage() {
  return (
    <div className="wrap">
      <h1>Legal</h1>
      <ul>
        <li><a href="/privacy">Privacy notice</a></li>
        <li><a href="/terms">Terms</a></li>
        <li><a href="/refunds">Refunds</a></li>
        <li><a href="/paia">PAIA</a></li>
        <li><a href="/legal/cookies">Cookies</a></li>
      </ul>
    </div>
  );
}
