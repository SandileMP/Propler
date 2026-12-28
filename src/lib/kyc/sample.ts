import { isValidSaId } from "../validation";
import { ManualKycProvider } from "./manual";
import type { KycProvider, KycResult, KycSubject, LivenessResult } from "./provider";

/**
 * Sandbox identity check. It uses synthetic data only.
 * It does not contact Home Affairs, a credit bureau or any government system.
 * Real personal data waits until FIC registration is settled.
 */
export class SampleKycProvider implements KycProvider {
  readonly name = "sample-kyc";

  async verify(subject: KycSubject): Promise<KycResult> {
    const reference = `KYC-SAMPLE-${subject.idNumber.slice(-4)}`;
    if (subject.idKind === "sa_id" && !isValidSaId(subject.idNumber)) {
      return {
        provider: this.name,
        reference,
        status: "failed",
        reason: "Sample check: the ID number failed the format or checksum test.",
      };
    }
    if (subject.idKind === "passport" && !/^[A-Z0-9]{6,12}$/i.test(subject.idNumber)) {
      return {
        provider: this.name,
        reference,
        status: "failed",
        reason: "Sample check: the passport number format was not accepted.",
      };
    }
    if (subject.fullName.trim().length < 3) {
      return {
        provider: this.name,
        reference,
        status: "review",
        reason: "Sample check: the name is too short for an automatic pass.",
      };
    }
    return {
      provider: this.name,
      reference,
      status: "passed",
      reason: "Sample check passed. This is not a Home Affairs or FICA verification.",
    };
  }

  async startLiveness(subject: KycSubject): Promise<LivenessResult> {
    const verified = await this.verify(subject);
    if (verified.status === "failed") {
      return {
        provider: this.name,
        reference: `LIVE-SAMPLE-${subject.idNumber.slice(-4)}`,
        status: "failed",
        reason: "Sample liveness hook: the identity check failed before a selfie step.",
      };
    }
    return {
      provider: this.name,
      reference: `LIVE-SAMPLE-${subject.idNumber.slice(-4)}`,
      status: "review",
      reason: "Sample liveness hook recorded. An operator must review the selfie placeholder. No image is stored.",
    };
  }
}

export function getKycProvider(): KycProvider {
  const selected = process.env.KYC_PROVIDER?.trim();
  const live = process.env.CHECKOUT_ENABLED?.trim().toLowerCase() === "true" || process.env.LAUNCH_MODE === "live" || process.env.NODE_ENV === "production";
  if (selected === "manual" || live) return new ManualKycProvider();
  if (selected && selected !== "sample") {
    throw new Error(`KYC provider "${selected}" is not wired yet. Set KYC_PROVIDER=manual for launch.`);
  }
  if (live) {
    throw new Error("The sample KYC adapter cannot run when checkout is enabled.");
  }
  return new SampleKycProvider();
}
