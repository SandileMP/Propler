// Applies the owner number and the shared WhatsApp group on every boot.
// With no group ID, group and private messages both stay closed: OpenClaw
// admits every group when the list is omitted, so the list is never left out.
import { readFileSync, writeFileSync } from "node:fs";

const [path] = process.argv.slice(2);
const { OWNER_WHATSAPP: owner, WHATSAPP_GROUP: group, SERVICE_ROLE } = process.env;
if (!owner) throw new Error("Missing environment variable OWNER_WHATSAPP");
const builder = SERVICE_ROLE === "builder";

const config = JSON.parse(readFileSync(path, "utf8"));
const wa = config.channels.whatsapp;
Object.assign(wa, {
  dmPolicy: "disabled",
  groupPolicy: group ? "allowlist" : "disabled",
  allowFrom: [owner],
  groupAllowFrom: [owner],
});
delete wa.groups;
delete config.broadcast;
config.bindings = [];
if (group) {
  wa.groups = { [group]: { requireMention: true } };
  config.bindings = [{
    agentId: builder ? "web-builder" : "desk",
    match: { channel: "whatsapp", peer: { kind: "group", id: group } },
  }];
  if (!builder) {
    config.broadcast = {
      [`whatsapp:${group}`]: { agents: ["company-reg", "pm", "marketing", "seo"], mentionGating: true, maxRounds: 1 },
    };
  }
}
writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
