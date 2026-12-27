import { pricing, provisionalNote, shownZar } from "@/config/pricing";
import { SignInGate } from "@/components/SignInGate";
import { activeSubscription } from "@/lib/subscriptions";
import { requireCustomer } from "@/lib/require-customer";
import { sqlOne } from "@/lib/db";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function SubscribePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { id } = await params;
  const company = await sqlOne<{ id: string }>("select id from companies where id = $1 and customer_id = $2", [id, session.customer.id]);
  if (!company) return <div className="wrap"><H1>Company not found</H1></div>;
  const current = await activeSubscription(id);
  return (
    <div className="wrap">
      <H1>Compliance subscription</H1>
      {provisionalNote() ? <p className="note">{provisionalNote()}</p> : null}
      {current ? <p>Current tier: {current.tier === "plus" ? pricing.tiers.plus.name : pricing.tiers.base.name} · {current.status}</p> : null}
      <form className="card" method="post" action="/api/companies/subscribe">
        <input type="hidden" name="company_id" value={id} />
        <fieldset>
          <legend>Choose a tier</legend>
          <label className="check"><input type="radio" name="tier" value="base" defaultChecked={current?.tier !== "plus"} /> {pricing.tiers.base.name} — {shownZar(pricing.tiers.base.annualZar, "/year")}</label>
          <p>{pricing.tiers.base.summary}</p>
          <label className="check"><input type="radio" name="tier" value="plus" defaultChecked={current?.tier === "plus"} /> {pricing.tiers.plus.name} — {shownZar(pricing.tiers.plus.annualZar, "/year")}</label>
          <p>{pricing.tiers.plus.summary}</p>
        </fieldset>
        {current?.tier === "base" ? <p>Upgrading from Base to Plus charges the price difference before Plus is enabled.</p> : null}
        <label className="check"><input type="checkbox" name="renewal" value="yes" required /> I agree to annual renewal until I cancel</label>
        <button className="primary" type="submit">Continue to subscription payment</button>
      </form>
    </div>
  );
}
