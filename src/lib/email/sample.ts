import type { EmailProvider, OutboundEmail } from "./provider";

/** Local stand-in. Does not send mail. */
export class SampleEmailProvider implements EmailProvider {
  readonly name = "sample";

  async send(message: OutboundEmail): Promise<{ provider: string; messageId: string }> {
    console.info(`sample email to ${message.to}: ${message.subject}`);
    return { provider: this.name, messageId: "sample" };
  }
}
