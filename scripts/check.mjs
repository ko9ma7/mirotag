import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

const requiredFiles = ["index.html", "styles.css", "game.js", "game-rules.js", "cloud.js", "config.js", "manifest.webmanifest", "sw.js", "assets/icon.svg"];
const missingFiles = requiredFiles.filter((file) => !existsSync(file));
if (missingFiles.length) throw new Error(`Missing deploy files: ${missingFiles.join(", ")}`);

for (const file of ["game.js", "game-rules.js", "cloud.js", "config.js", "sw.js"]) execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });

const html = readFileSync("index.html", "utf8");
const game = readFileSync("game.js", "utf8");
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
const referencedIds = [...game.matchAll(/"([A-Za-z][A-Za-z0-9]+)"/g)].map((match) => match[1]).filter((id) => /^[a-z][A-Za-z0-9]+(?:Button|Dialog|View|Canvas|Input|Form|List|Status|Progress|Count|Text|Title|Summary|Score|Timer|Role|Badge|Notice|Stick|Knob|Preview|Initial|Message|Section|Lobby|Choice|Account)$/.test(id));
const missingIds = [...new Set(referencedIds)].filter((id) => !htmlIds.has(id));
if (missingIds.length) throw new Error(`Missing HTML ids referenced by game.js: ${missingIds.join(", ")}`);

const manifest = JSON.parse(readFileSync("manifest.webmanifest", "utf8"));
if (!manifest.name || !manifest.start_url || !manifest.icons?.length) throw new Error("PWA manifest is incomplete");

const { MAPS, rolePlan } = await import("../game-rules.js");
for (const map of Object.values(MAPS)) for (let humans = 1; humans <= map.capacity; humans += 1) {
  const plan = rolePlan(map, humans);
  if (plan.humanTaggers < 1 || plan.humanTaggers + plan.aiTaggers !== map.taggers || plan.humans + plan.ai !== map.capacity || plan.runners < 1) throw new Error(`Invalid role plan for ${map.id} with ${humans} humans`);
}

console.log(`Static checks passed: ${requiredFiles.length} deploy files, ${htmlIds.size} DOM ids, valid JavaScript and manifest.`);
