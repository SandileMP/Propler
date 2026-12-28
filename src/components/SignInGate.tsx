import { brand } from "@/config/brand";
import { H1 } from "@/components/Heading";

export function SignInGate({ reason }: { reason?: string }) {
  return (
    <div className="wrap">
      <H1>Sign in to continue</H1>
      <p>Customer and operator pages need a signed-in email address.</p>
      {reason ? <p className="small">Sign-in status: {reason}</p> : null}
      <p><a className="btn btn-primary" href="/login">Email me a sign-in link</a></p>
      <p><a href="/">{brand.name} home</a></p>
    </div>
  );
}

export function Forbidden() {
  return (
    <div className="wrap">
      <H1>Operator access only</H1>
      <p>This queue is limited to the admin allowlist.</p>
      <p><a href="/app">Back to your account</a></p>
    </div>
  );
}
