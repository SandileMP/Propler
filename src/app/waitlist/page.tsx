import { ComingSoonNotice } from "@/components/ComingSoonNotice";
import { H1 } from "@/components/Heading";
import { WaitlistForm } from "@/components/WaitlistForm";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { pageMetadata } from "@/lib/page-meta";

export const metadata = {
  ...pageMetadata({
    title: "Join the waitlist",
    description: "Join the Propler waitlist for launch updates.",
    path: "/waitlist",
  }),
  robots: { index: true, follow: true },
};

export default function WaitlistPage() {
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>Join the Propler waitlist</H1>
      <ComingSoonNotice />
      <p>Leave your details and we&apos;ll let you know when Propler opens. Joining the waitlist is free and doesn&apos;t commit you to anything.</p>
      <WaitlistForm />
    </div>
  );
}
