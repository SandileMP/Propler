// Fill __NAME__ placeholders, apply per-agent model overrides and set who may talk to the bot.
import { readFileSync, writeFileSync } from "node:fs";

const [template, target, overrides = "{}"] = process.argv.slice(2);
const text = readFileSync(template, "utf8").replace(/__([A-Z_]+)__/g, (_, name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return JSON.stringify(value).slice(1, -1);
});
const config = JSON.parse(text);
for (const [agent, model] of Object.entries(JSON.parse(overrides))) {
  if (config.agents.entries[agent]) config.agents.entries[agent].model = { primary: model };
}
// Without an owner ID the bot only offers pairing, which grants nothing until approved.
const owner = process.env.OWNER_TELEGRAM_ID;
if (owner) {
  Object.assign(config.channels.telegram, { dmPolicy: "allowlist", allowFrom: [owner] });
  config.commands = { ...config.commands, ownerAllowFrom: [`telegram:${owner}`] };
}
writeFileSync(target, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
