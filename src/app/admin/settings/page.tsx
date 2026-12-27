import { brand } from "@/config/brand";
import { launchMode } from "@/config/launch";
import { offer } from "@/config/offer";
import { pricing } from "@/config/pricing";
import { Forbidden, SignInGate } from "@/components/SignInGate";
import { requireStaff } from "@/lib/admin";
import { getViewer } from "@/lib/auth";
import { getEmailProvider } from "@/lib/email";
import { getKycProvider } from "@/lib/kyc/sample";
import { getPaymentProvider } from "@/lib/payments";
import { H1 } from "@/components/Heading";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  if (!(await getViewer()).verified) return <SignInGate />;
  if (!(await requireStaff())) return <Forbidden />;
  return (
    <div className="wrap">
      <H1>Settings</H1>
      <p>Brand: {brand.name}</p>
      <p>Launch mode: {launchMode()}</p>
      <p>Initial beneficial ownership: included in every registration.</p>
      <p>Prices provisional: {pricing.pricesProvisional ? "yes" : "no"}</p>
      <p>Registration: {pricing.registration.totalZar}</p>
      <p>{pricing.tiers.base.name}: {pricing.tiers.base.annualZar}/year</p>
      <p>{pricing.tiers.plus.name}: {pricing.tiers.plus.annualZar}/year</p>
      <p>Domain: {pricing.email.domainAnnualZar}/year. Email: {pricing.email.perUserMonthlyZar}/user/month.</p>
      <p>Payment provider: {getPaymentProvider().name}. Identity provider: {getKycProvider().name}. Email provider: {getEmailProvider().name}. Domain provider: {process.env.DOMAIN_PROVIDER?.trim() || "sample"}.</p>
    </div>
  );
}
