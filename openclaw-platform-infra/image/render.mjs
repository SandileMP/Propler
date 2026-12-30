// Fill __NAME__ placeholders from the environment and apply per-agent model overrides.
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
writeFileSync(target, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
