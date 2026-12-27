import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import type { EmailProvider, OutboundEmail } from "./provider";

export function sesConfigured(): boolean {
  return (process.env.SES_FROM_ADDRESS?.trim() ?? "") !== "";
}

export class SesEmailProvider implements EmailProvider {
  readonly name = "ses";
  private readonly client = new SESv2Client({ region: process.env.AWS_REGION?.trim() || "af-south-1" });

  async send(message: OutboundEmail): Promise<{ provider: string; messageId: string }> {
    const from = process.env.SES_FROM_ADDRESS?.trim() ?? "";
    if (!from) throw new Error("SES_FROM_ADDRESS is not set");
    const result = await this.client.send(
      new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: [message.to] },
        Content: {
          Simple: {
            Subject: { Data: message.subject, Charset: "UTF-8" },
            Body: { Text: { Data: message.text, Charset: "UTF-8" } },
          },
        },
        ConfigurationSetName: process.env.SES_CONFIGURATION_SET?.trim() || undefined,
      }),
    );
    return { provider: this.name, messageId: result.MessageId ?? "" };
  }
}
