import { SignInGate } from "@/components/SignInGate";
import { requireCustomer } from "@/lib/require-customer";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function ExistingCompanyPage() {
  const session = await requireCustomer();
  if (!session) return <SignInGate />;
  return (
    <div className="wrap">
      <H1>Add an existing company</H1>
      <p>Use synthetic details for this test. Staff check standing manually. This form does not contact CIPC.</p>
      <form className="card" method="post" action="/api/companies/existing">
        <div className="field"><label htmlFor="legal_name">Company name</label><input id="legal_name" name="legal_name" required defaultValue="Synthetic Existing (Pty) Ltd" /></div>
        <div className="field"><label htmlFor="registration_number">Registration number</label><input id="registration_number" name="registration_number" required defaultValue="2020/000000/07" /></div>
        <div className="field"><label htmlFor="registered_on">Registration date</label><input id="registered_on" name="registered_on" type="date" required defaultValue="2020-04-15" /></div>
        <button className="primary" type="submit">Save company</button>
      </form>
    </div>
  );
}
