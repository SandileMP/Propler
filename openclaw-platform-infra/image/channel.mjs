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
// Plugins that ship in the image. Their paths are refreshed on every boot.
const lib = "/usr/local/lib/openclaw-";
const others = (config.plugins.load?.paths ?? []).filter((p) => !p.startsWith(lib));
config.plugins.load = { ...config.plugins.load, paths: [...others, `${lib}documents`] };
config.plugins.entries.documents = { enabled: true };

// Each agent's file tools stay in its own folder, so none can read another's files or this
// process's secrets.
config.tools.fs = { ...config.tools.fs, workspaceOnly: true };

config.browser = { headless: true, noSandbox: true, ...config.browser };
if (process.env.WEB_SEARCH_PROVIDER) {
  config.tools.web = { ...config.tools.web, search: { provider: process.env.WEB_SEARCH_PROVIDER } };
}

// The personal assistant moved to its own server. Remove what earlier boots added here.
delete config.plugins.entries["google-readonly"];
delete config.agents.entries.assistant;
delete tg.accounts.assistant;
config.bindings = config.bindings.filter((b) => b.agentId !== "assistant");
writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
