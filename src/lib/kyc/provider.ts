export type KycSubject = {
  fullName: string;
  idKind: "sa_id" | "passport";
  idNumber: string;
};

export type KycResult = {
  provider: string;
  reference: string;
  status: "passed" | "failed" | "review";
  reason: string;
};

export type LivenessResult = {
  provider: string;
  reference: string;
  status: "passed" | "failed" | "review" | "not_started";
  reason: string;
};

export interface KycProvider {
  readonly name: string;
  verify(subject: KycSubject): Promise<KycResult>;
  /** Placeholder hook for a selfie or liveness check. The sandbox never stores a real image. */
  startLiveness(subject: KycSubject): Promise<LivenessResult>;
}
