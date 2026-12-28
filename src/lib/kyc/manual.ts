import type { KycProvider, KycResult, KycSubject, LivenessResult } from "./provider";
import { isValidSaId } from "../validation";

/**
 * Launch KYC is manual. Format checks can fail a submission, but a pass
 * never verifies the person. An operator approves after reviewing uploads.
 */
export class ManualKycProvider implements KycProvider {
  readonly name = "manual-kyc";

  async verify(subject: KycSubject): Promise<KycResult> {
    const reference = `KYC-MANUAL-${subject.idNumber.slice(-4)}`;
    if (subject.idKind === "sa_id" && !isValidSaId(subject.idNumber)) {
      return { provider: this.name, reference, status: "failed", reason: "The South African ID number failed the format or checksum check." };
    }
    if (subject.fullName.trim().length < 3) {
      return { provider: this.name, reference, status: "failed", reason: "Enter the director's full name." };
    }
    return {
      provider: this.name,
      reference,
      status: "review",
      reason: "Documents received. An operator must approve this identity check before filing.",
    };
  }

  async startLiveness(subject: KycSubject): Promise<LivenessResult> {
    const verified = await this.verify(subject);
    if (verified.status === "failed") {
      return { provider: this.name, reference: verified.reference, status: "failed", reason: verified.reason };
    }
    return {
      provider: this.name,
      reference: `LIVE-MANUAL-${subject.idNumber.slice(-4)}`,
      status: "review",
      reason: "Selfie received. An operator reviews it with the ID copy and proof of address.",
    };
  }
}
