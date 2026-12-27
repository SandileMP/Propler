import type { Metadata } from "next";
import { absoluteUrl } from "@/config/origin";
import { ComingSoonNotice } from "@/components/ComingSoonNotice";
import { H1 } from "@/components/Heading";
import { WaitlistForm } from "@/components/WaitlistForm";

export const metadata: Metadata = {
  title: "Join the waitlist",
  description: "Join the Propler waitlist for launch updates.",
  alternates: { canonical: absoluteUrl("/waitlist") },
  robots: { index: true, follow: true },
};

export default function WaitlistPage() {
  return (
    <div className="wrap">
      <H1>Join the Propler waitlist</H1>
      <ComingSoonNotice />
      <p>Leave your details and we&apos;ll let you know when Propler opens. Joining the waitlist is free and doesn&apos;t commit you to anything.</p>
      <WaitlistForm />
    </div>
  );
}
