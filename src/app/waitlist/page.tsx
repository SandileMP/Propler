import type { Metadata } from "next";
import { isPrelaunch } from "@/config/launch";
import { absoluteUrl } from "@/config/origin";
import { ComingSoonNotice } from "@/components/ComingSoonNotice";
import { H1 } from "@/components/Heading";
import { WaitlistForm } from "@/components/WaitlistForm";

export const metadata: Metadata = {
  title: "Join the waitlist",
  description: "Join the waitlist for company registration and compliance support.",
  alternates: { canonical: absoluteUrl("/waitlist") },
  robots: { index: true, follow: true },
};

export default function WaitlistPage() {
  return (
    <div className="wrap">
      <H1>Join the waitlist</H1>
      <ComingSoonNotice />
      <p>Leave an email address. Name and service interest are optional. We will use these details only to contact you about this service.</p>
      {!isPrelaunch() ? <p className="note">Checkout is open. You can also <a href="/start">start a registration</a>.</p> : null}
      <WaitlistForm />
    </div>
  );
}
