import { invitationByToken } from "@/lib/registration";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string; done?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const invite = await invitationByToken(token);
  return (
    <div className="wrap">
      <H1>Director invitation</H1>
      {!invite ? <p className="error">This invitation is not valid.</p> : null}
      {query.done ? <p className="ok">Your documents were received. An operator reviews them before filing.</p> : null}
      {query.error ? <p className="error">{query.error}</p> : null}
      {invite && !query.done ? (
        <form className="card" method="post" action="/api/invite" encType="multipart/form-data">
          <input type="hidden" name="token" value={token} />
          <p>Complete this check yourself. Upload your ID, a selfie, and proof of address. Do not send a CSD password or one-time PIN.</p>
          <div className="field"><label htmlFor="id_number">South African ID number</label><input id="id_number" name="id_number" required /></div>
          <div className="field"><label htmlFor="purpose">Business purpose</label><input id="purpose" name="purpose" required /></div>
          <div className="field"><label htmlFor="funds">Expected source of funds</label><input id="funds" name="funds" required /></div>
          <label className="check"><input type="checkbox" name="pep" value="yes" /> I am a politically exposed person</label>
          <label className="check"><input type="checkbox" name="consent" value="yes" required /> I consent to act as director and confirm I am eligible</label>
          <div className="field"><label htmlFor="id_copy">ID copy</label><input id="id_copy" name="id_copy" type="file" accept=".pdf,image/jpeg,image/png" required /></div>
          <div className="field"><label htmlFor="selfie">Selfie</label><input id="selfie" name="selfie" type="file" accept="image/jpeg,image/png" required /></div>
          <div className="field"><label htmlFor="proof_of_address">Proof of address</label><input id="proof_of_address" name="proof_of_address" type="file" accept=".pdf,image/jpeg,image/png" required /></div>
          <button className="primary" type="submit">Submit my check</button>
        </form>
      ) : null}
    </div>
  );
}
