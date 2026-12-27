import { offer } from "@/config/offer";
import { emailPriceLabel, pricing, shownZar } from "@/config/pricing";
import { site } from "@/config/site";
import { SignInGate } from "@/components/SignInGate";
import { WizardNav } from "@/components/WizardNav";
import { Placeholder } from "@/components/Placeholder";
import { listDirectors, getApplication } from "@/lib/registration";
import { requireCustomer } from "@/lib/require-customer";
import { sql } from "@/lib/db";
import { syntheticSaId } from "@/lib/synthetic";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function RegisterStepPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; step: string }>;
  searchParams: Promise<{ error?: string; invite?: string }>;
}) {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  const { id, step } = await params;
  const query = await searchParams;
  const application = await getApplication(id, session.customer.id);
  if (!application) return <div className="wrap"><H1>Application not found</H1></div>;
  const directors = await listDirectors(id);

  return (
    <div className="wrap">
      <H1>Company registration</H1>
      <p className="note">Use synthetic test data only. Do not enter a real ID number or a real person&apos;s details. Sample ID for testing: {syntheticSaId(1)}</p>
      <WizardNav id={id} current={step} />
      {query.error ? <p className="error" role="alert">{query.error}</p> : null}

      {step === "eligibility" ? (
        <form className="card" method="post" action="/api/register/step">
          <input type="hidden" name="application_id" value={id} />
          <input type="hidden" name="step" value="eligibility" />
          <div className="field"><label htmlFor="full_name">Full name</label><input id="full_name" name="full_name" required defaultValue="Synthetic Founder" /></div>
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" required defaultValue="founder@example.com" /></div>
          <div className="field"><label htmlFor="mobile">Mobile</label><input id="mobile" name="mobile" required defaultValue="0820000001" /></div>
          <fieldset>
            <legend>Eligibility</legend>
            <label className="check"><input type="checkbox" name="sa_directors" value="yes" required /> All directors are adults with South African ID numbers</label>
            <label className="check"><input type="checkbox" name="pty" value="yes" required /> This is a standard private company with the short standard MOI</label>
            <label className="check"><input type="checkbox" name="individuals" value="yes" required /> Shareholders are individuals only</label>
          </fieldset>
          <label className="check"><input type="checkbox" name="privacy" value="yes" required /> I have read the <a href="/privacy">privacy notice</a></label>
          <label className="check"><input type="checkbox" name="marketing" value="yes" /> Optional marketing email</label>
          <button className="primary" type="submit">Save and continue</button>
        </form>
      ) : null}

      {step === "name" ? (
        <form className="card" method="post" action="/api/register/step">
          <input type="hidden" name="application_id" value={id} />
          <input type="hidden" name="step" value="name" />
          <label className="check"><input type="radio" name="with_name" value="yes" defaultChecked={application.with_name} /> Named company</label>
          <label className="check"><input type="radio" name="with_name" value="no" defaultChecked={!application.with_name} /> Register without a name</label>
          <p>Enter 1 to {site.nameOptionLimit} names, without the (Pty) Ltd suffix. A suggestion is not a reserved name. This form does not check CIPC.</p>
          {[1, 2, 3, 4].map((n) => (
            <div className="field" key={n}><label htmlFor={`name${n}`}>Name {n}</label><input id={`name${n}`} name={`name${n}`} defaultValue={application.names[n - 1] ?? (n === 1 ? "Synthetic Karoo Works" : "")} /></div>
          ))}
          <div className="field"><label htmlFor="fallback">If every name fails</label><input id="fallback" name="fallback" defaultValue={application.fallback || "Ask me for new names"} /></div>
          <button className="primary" type="submit">Save and continue</button>
        </form>
      ) : null}

      {step === "directors" ? (
        <div className="card">
          <form method="post" action="/api/register/step">
            <input type="hidden" name="application_id" value={id} />
            <input type="hidden" name="step" value="directors" />
            <div className="field"><label htmlFor="full_name">First names</label><input id="full_name" name="full_name" required defaultValue="Synthetic" /></div>
            <div className="field"><label htmlFor="surname">Surname</label><input id="surname" name="surname" required defaultValue="Director" /></div>
            <div className="field"><label htmlFor="id_number">Synthetic SA ID number</label><input id="id_number" name="id_number" required defaultValue={syntheticSaId(1)} /></div>
            <div className="field"><label htmlFor="email">Director email</label><input id="email" name="email" type="email" required defaultValue="director@example.com" /></div>
            <div className="field"><label htmlFor="mobile">Director mobile</label><input id="mobile" name="mobile" required defaultValue="0820000002" /></div>
            <div className="field"><label htmlFor="residential">Residential address</label><textarea id="residential" name="residential" required defaultValue="1 Sample Street, Cape Town" /></div>
            <div className="field"><label htmlFor="postal">Postal address</label><textarea id="postal" name="postal" required defaultValue="1 Sample Street, Cape Town" /></div>
            <button className="primary" type="submit">Add director and create invitation</button>
          </form>
          <ul>
            {directors.map((director) => (
              <li key={director.id}>{director.full_name} {director.surname} · ID {director.id_hint}</li>
            ))}
          </ul>
          {query.invite ? <p className="ok">Invitation link for the director: <a href={`/invite/${query.invite}`}>/invite/{query.invite}</a></p> : null}
          {directors.length > 0 ? <p><a className="btn btn-secondary" href={`/app/register/${id}/kyc`}>Continue to KYC</a></p> : null}
        </div>
      ) : null}

      {step === "kyc" ? (
        <div className="card">
          <p>Each director completes their own identity check from the invitation link. The founder cannot consent or verify for another director.</p>
          <p>Upload happens on the invitation page. The sample check does not contact Home Affairs.</p>
          <a className="btn btn-primary" href={`/app/register/${id}/company`}>Continue</a>
        </div>
      ) : null}

      {step === "company" ? (
        <form className="card" method="post" action="/api/register/step">
          <input type="hidden" name="application_id" value={id} />
          <input type="hidden" name="step" value="company" />
          <div className="field"><label htmlFor="activity">Business activity</label><input id="activity" name="activity" required defaultValue="Synthetic software services" /></div>
          <div className="field"><label htmlFor="office">Registered office in South Africa</label><textarea id="office" name="office" required defaultValue="1 Sample Street, Cape Town" /></div>
          <div className="field"><label htmlFor="year_end">Financial year end</label><input id="year_end" name="year_end" required defaultValue="February" /></div>
          <div className="field"><label htmlFor="shares">Issued shares</label><input id="shares" name="shares" type="number" required defaultValue={100} /></div>
          <div className="field"><label htmlFor="holder">Shareholder</label><input id="holder" name="holder" required defaultValue="Synthetic Director" /></div>
          <div className="field"><label htmlFor="bo">Beneficial owner</label><input id="bo" name="bo" required defaultValue="Synthetic Director" /></div>
          <button className="primary" type="submit">Save and continue</button>
        </form>
      ) : null}

      {step === "consent" ? (
        <form className="card" method="post" action="/api/register/step">
          <input type="hidden" name="application_id" value={id} />
          <input type="hidden" name="step" value="consent" />
          <label className="check"><input type="checkbox" name="moi" value="yes" required /> I accept the standard MOI</label>
          <label className="check"><input type="checkbox" name="director_consent" value="yes" required /> The director consent on this test application is recorded for the invited director after they complete their own invitation</label>
          <label className="check"><input type="checkbox" name="mandate" value="yes" required /> I authorise filing of the approved application</label>
          <label className="check"><input type="checkbox" name="accuracy" value="yes" required /> I confirm the details are accurate</label>
          <button className="primary" type="submit">Save consents</button>
        </form>
      ) : null}

      {step === "checkout" ? (
        <form className="card" method="post" action="/api/register/step">
          <input type="hidden" name="application_id" value={id} />
          <input type="hidden" name="step" value="checkout" />
          <p>CIPC fee and service fee are calculated on the server.</p>
          <Placeholder>{pricing.registration.feeSplitNote}</Placeholder>
          <Placeholder>{offer.boCopy}</Placeholder>
          <fieldset>
            <legend>Optional subscription, unticked by default</legend>
            <label className="check"><input type="radio" name="tier" value="" defaultChecked /> No subscription</label>
            <label className="check"><input type="radio" name="tier" value="base" /> {pricing.tiers.base.name} — {shownZar(pricing.tiers.base.annualZar, "/year")}</label>
            <label className="check"><input type="radio" name="tier" value="plus" /> {pricing.tiers.plus.name} — {shownZar(pricing.tiers.plus.annualZar, "/year")}</label>
          </fieldset>
          <label className="check"><input type="checkbox" name="domain" value="yes" /> Add a .co.za domain — {shownZar(pricing.email.domainAnnualZar, "/year")}</label>
          <label className="check"><input type="checkbox" name="email" value="yes" /> Add one business email user — {shownZar(pricing.email.perUserMonthlyZar, " for the first month")}</label>
          <p>{emailPriceLabel()}.</p>
          <label className="check"><input type="checkbox" name="terms" value="yes" required /> I accept the <a href="/terms">terms</a>, <a href="/refunds">refund policy</a> and renewal terms</label>
          <button className="primary" type="submit">Continue to payment</button>
        </form>
      ) : null}

      {step === "tracking" ? (
        <div className="card">
          <p>Status: {application.status}</p>
          <p>Tracking continues on the order page after payment.</p>
          <a href="/app">Back to the dashboard</a>
        </div>
      ) : null}
    </div>
  );
}
