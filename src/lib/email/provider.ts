export type OutboundEmail = {
  to: string;
  subject: string;
  text: string;
};

export interface EmailProvider {
  readonly name: string;
  send(message: OutboundEmail): Promise<{ provider: string; messageId: string }>;
}
