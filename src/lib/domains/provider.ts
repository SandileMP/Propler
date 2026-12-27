export type DomainCheck = {
  domain: string;
  available: boolean;
  provider: string;
  note: string;
};

export interface DomainProvider {
  readonly name: string;
  check(domain: string): Promise<DomainCheck>;
}
