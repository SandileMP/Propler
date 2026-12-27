export type ScanResult = {
  status: "clean" | "infected" | "pending";
  detail: string;
};

/**
 * Malware-scan hook.
 * `stub` marks ordinary files clean and treats a name containing eicar as infected.
 * `guardduty` leaves the object pending until GuardDuty Malware Protection for S3 reports a result.
 */
export async function scanDocument(input: { filename: string; bytes?: Buffer }): Promise<ScanResult> {
  const mode = process.env.MALWARE_SCAN?.trim() || "stub";
  if (mode === "guardduty") {
    return { status: "pending", detail: "Waiting for GuardDuty Malware Protection for S3." };
  }
  const haystack = `${input.filename} ${input.bytes?.subarray(0, 80).toString("utf8") ?? ""}`.toLowerCase();
  if (haystack.includes("eicar")) {
    return { status: "infected", detail: "Stub scanner matched the EICAR test marker." };
  }
  return { status: "clean", detail: "Stub scanner found no test marker." };
}

export function documentReadable(scanStatus: string, uploadStatus: string): boolean {
  return uploadStatus === "ready" && scanStatus === "clean";
}
