import type { Metadata } from "next";
import { FaqList } from "@/components/FaqList";
import { homepageFaqs } from "@/content/homepage";
import { absoluteUrl } from "@/config/origin";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Help",
  description: "Answers about registration cost, CIPC self-service, timing and compliance.",
  alternates: { canonical: absoluteUrl("/help") },
};

export default function HelpPage() {
  return (
    <div className="wrap">
      <H1>Help</H1>
      <FaqList items={[...homepageFaqs]} />
      <p>See the <a href="/refunds">refund and cancellation policy</a>.</p>
    </div>
  );
}
