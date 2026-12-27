import type { DomainCheck, DomainProvider } from "./provider";

/** Mock registrar. Does not contact a registry or a government portal. */
export class SampleDomainProvider implements DomainProvider {
  readonly name = "sample-registrar";

  async check(domain: string): Promise<DomainCheck> {
    const normalised = domain.trim().toLowerCase();
    const taken = normalised.startsWith("taken") || normalised === "example.co.za";
    return {
      domain: normalised,
      available: !taken && /^[a-z0-9-]+\.co\.za$/.test(normalised),
      provider: this.name,
      note: "Sample availability only. No registrar API was called.",
    };
  }
}

export function getDomainProvider(): DomainProvider {
  const selected = process.env.DOMAIN_PROVIDER?.trim() || "sample";
  if (selected !== "sample") {
    throw new Error(`Domain provider "${selected}" is not wired yet.`);
  }
  return new SampleDomainProvider();
}
