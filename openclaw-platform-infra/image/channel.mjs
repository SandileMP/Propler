// Applies the owner's Telegram ID and the shared group on every boot.
// Without an owner ID, private chats only offer pairing (which grants nothing until
// approved) and groups stay closed.
import { readFileSync, writeFileSync } from "node:fs";

const [path] = process.argv.slice(2);
const { OWNER_TELEGRAM_ID: owner = "", TELEGRAM_GROUP_ID: group = "" } = process.env;

const config = JSON.parse(readFileSync(path, "utf8"));
const tg = config.channels.telegram;
const openGroup = Boolean(owner && group);
tg.dmPolicy = owner ? "allowlist" : "pairing";
tg.groupPolicy = openGroup ? "allowlist" : "disabled";
if (owner) {
  tg.allowFrom = [owner];
  tg.groupAllowFrom = [owner];
  config.commands = { ...config.commands, ownerAllowFrom: [`telegram:${owner}`] };
} else {
  delete tg.allowFrom;
  delete tg.groupAllowFrom;
}
if (openGroup) tg.groups = { [group]: { requireMention: true } };
else delete tg.groups;
writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
