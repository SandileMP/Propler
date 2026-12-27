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

export interface KycProvider {
  readonly name: string;
  verify(subject: KycSubject): Promise<KycResult>;
}
