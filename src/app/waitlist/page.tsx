import { ComingSoonNotice } from "@/components/ComingSoonNotice";
import { H1 } from "@/components/Heading";
import { WaitlistForm } from "@/components/WaitlistForm";
import { SiteJsonLd } from "@/components/SiteJsonLd";
import { checkoutEnabled } from "@/config/launch";
import { pageMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";

export const metadata = {
  ...pageMetadata({
    title: "Join the waitlist",
    description: "Join the Propler waitlist for updates.",
    path: "/waitlist",
  }),
  robots: { index: true, follow: true },
};

export default function WaitlistPage() {
  const open = checkoutEnabled();
  return (
    <div className="wrap">
      <SiteJsonLd />
      <H1>Join the Propler waitlist</H1>
      <ComingSoonNotice />
      <p>{open ? "Checkout is open. Company registration is available at the R749 launch price. Leave your details if you want updates instead of starting an order." : "Leave your details and we'll let you know when Propler opens. Joining the waitlist is free and doesn't commit you to anything."}</p>
      {open ? <p><a className="btn btn-primary" href="/register-a-company">Register a company</a></p> : null}
      <WaitlistForm checkoutOpen={open} />
    </div>
  );
}
