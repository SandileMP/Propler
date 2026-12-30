// Applies the owner number and approved WhatsApp groups on every boot.
// With no groups listed, group and private messages both stay closed: OpenClaw
// admits every group when the list is omitted, so the list is never left out.
import { readFileSync, writeFileSync } from "node:fs";

const [path] = process.argv.slice(2);
const { OWNER_WHATSAPP: owner, WHATSAPP_GROUPS = "{}", SERVICE_ROLE } = process.env;
if (!owner) throw new Error("Missing environment variable OWNER_WHATSAPP");

const agents = SERVICE_ROLE === "builder"
  ? { dev: "web-builder" }
  : { hq: "company-reg", pm: "pm", marketing: "marketing", seo: "seo" };
const ids = JSON.parse(WHATSAPP_GROUPS);
const open = Object.entries(agents).filter(([key]) => ids[key]);

const config = JSON.parse(readFileSync(path, "utf8"));
const wa = config.channels.whatsapp;
Object.assign(wa, {
  dmPolicy: "disabled",
  groupPolicy: open.length ? "allowlist" : "disabled",
  allowFrom: [owner],
  groupAllowFrom: [owner],
});
if (open.length) wa.groups = Object.fromEntries(open.map(([key]) => [ids[key], { requireMention: false }]));
else delete wa.groups;
config.bindings = open.map(([key, agentId]) => ({
  agentId,
  match: { channel: "whatsapp", peer: { kind: "group", id: ids[key] } },
}));
writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
