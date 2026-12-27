import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const target = "out/index.html";
const original = readFileSync(target, "utf8");

function runCheck() {
  return spawnSync(process.execPath, ["scripts/placeholder-check.mjs", "out"], { encoding: "utf8" });
}

const clean = runCheck();
if (clean.status !== 0) {
  console.error(clean.stderr || clean.stdout);
  console.error("placeholder-proof: clean build failed");
  process.exit(1);
}

writeFileSync(target, original.replace("</body>", "{BRAND}</body>"));
const dirty = runCheck();
writeFileSync(target, original);

if (dirty.status === 0) {
  console.error("placeholder-proof: injected placeholder did not fail the check");
  process.exit(1);
}
if (!`${dirty.stderr}${dirty.stdout}`.includes("{BRAND}")) {
  console.error(dirty.stderr || dirty.stdout);
  console.error("placeholder-proof: dirty build failed for the wrong reason");
  process.exit(1);
}

const restored = runCheck();
if (restored.status !== 0) {
  console.error(restored.stderr || restored.stdout);
  console.error("placeholder-proof: restored build failed");
  process.exit(1);
}

console.log("placeholder-proof: injected placeholder failed, clean build passed");
