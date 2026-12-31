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
const google = Boolean(process.env.GOOGLE_REFRESH_TOKEN);
const others = (config.plugins.load?.paths ?? []).filter((p) => !p.startsWith(lib));
config.plugins.load = {
  ...config.plugins.load,
  paths: [...others, `${lib}documents`, ...(google ? [`${lib}google`] : [])],
};
config.plugins.entries.documents = { enabled: true };
if (google) config.plugins.entries["google-readonly"] = { enabled: true };
else delete config.plugins.entries["google-readonly"];

// Each agent's file tools stay in its own folder, so none can read another's files or this
// process's secrets.
config.tools.fs = { ...config.tools.fs, workspaceOnly: true };

// The personal assistant exists only once its bot token does. It is added here, on every
// boot, because openclaw.json itself is rendered only once.
if (process.env.TELEGRAM_BOT_TOKEN_ASSISTANT) {
  config.agents.entries.assistant ??= {
    workspace: "/home/node/.openclaw/workspace-assistant",
    agentDir: "/home/node/.openclaw/agents/assistant/agent",
    model: { primary: "amazon-bedrock/global.anthropic.claude-sonnet-5-6" },
    // No shell: it reads untrusted web pages. Not part of agent-to-agent.
    tools: { deny: ["exec", "process"] },
    identity: { name: "assistant" },
  };
  tg.accounts.assistant = {
    botToken: { source: "env", provider: "default", id: "TELEGRAM_BOT_TOKEN_ASSISTANT" },
    groupPolicy: "disabled",
  };
  if (!config.bindings.some((b) => b.agentId === "assistant")) {
    config.bindings.push({ agentId: "assistant", match: { channel: "telegram", accountId: "assistant" } });
  }
  config.browser = { headless: true, noSandbox: true, ...config.browser };
  if (process.env.WEB_SEARCH_PROVIDER) {
    config.tools.web = { ...config.tools.web, search: { provider: process.env.WEB_SEARCH_PROVIDER } };
  }
}
writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
