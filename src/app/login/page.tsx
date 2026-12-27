import type { Metadata } from "next";
import { H1 } from "@/components/Heading";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="wrap">
      <H1>Log in</H1>
      <p>Account access uses Grok Bot sign-in. There is no separate password on this site.</p>
      <p><a className="btn btn-primary" href="/app">Continue to your account</a></p>
    </div>
  );
}
