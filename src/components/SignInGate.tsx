import { brand } from "@/config/brand";
import { H1 } from "@/components/Heading";

export function SignInGate({ reason }: { reason?: string }) {
  return (
    <div className="wrap">
      <H1>Sign in to continue</H1>
      <p>
        Customer and operator pages use Grok Bot sign-in. This app does not have its own password login.
      </p>
      <p className="muted">
        If you are viewing the local preview, the signed-in viewer is simulated. A published private or team app asks you to sign in before these pages open.
      </p>
      {reason ? <p className="small">Sign-in status: {reason}</p> : null}
      <p><a href="/">{brand.name} home</a></p>
    </div>
  );
}

export function Forbidden() {
  return (
    <div className="wrap">
      <H1>Operator access only</H1>
      <p>This queue is limited to operators. Team admins can open it. On a private app, the owner can open it for testing.</p>
      <p><a href="/app">Back to your account</a></p>
    </div>
  );
}
