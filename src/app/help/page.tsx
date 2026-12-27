import type { Metadata } from "next";
import { FaqList } from "@/components/FaqList";
import { homepageFaqs } from "@/content/homepage";
import { absoluteUrl } from "@/config/origin";

export const metadata: Metadata = {
  title: "Help",
  description: "Answers about registration cost, CIPC self-service, timing and compliance.",
  alternates: { canonical: absoluteUrl("/help") },
};

export default function HelpPage() {
  return (
    <div className="wrap">
      <h1>Help</h1>
      <FaqList items={[...homepageFaqs]} />
      <p>Refund and cancellation answers will be added once those terms are confirmed. See the <a href="/legal/refunds">draft refund policy</a>.</p>
    </div>
  );
}
