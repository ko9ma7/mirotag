import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

const requiredFiles = ["index.html", "styles.css", "game.js", "game-rules.js", "catalog.js", "cloud.js", "config.js", "manifest.webmanifest", "sw.js", "assets/icon.svg"];
const missingFiles = requiredFiles.filter((file) => !existsSync(file));
if (missingFiles.length) throw new Error(`Missing deploy files: ${missingFiles.join(", ")}`);

for (const file of ["game.js", "game-rules.js", "catalog.js", "cloud.js", "config.js", "sw.js"]) execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });

const html = readFileSync("index.html", "utf8");
const game = readFileSync("game.js", "utf8");
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
const referencedIds = [...game.matchAll(/"([A-Za-z][A-Za-z0-9]+)"/g)].map((match) => match[1]).filter((id) => /^[a-z][A-Za-z0-9]+(?:Button|Dialog|View|Canvas|Input|Form|List|Status|Progress|Count|Text|Title|Summary|Score|Timer|Role|Badge|Notice|Stick|Knob|Preview|Initial|Message|Section|Lobby|Choice|Account)$/.test(id));
const missingIds = [...new Set(referencedIds)].filter((id) => !htmlIds.has(id));
if (missingIds.length) throw new Error(`Missing HTML ids referenced by game.js: ${missingIds.join(", ")}`);

const manifest = JSON.parse(readFileSync("manifest.webmanifest", "utf8"));
if (!manifest.name || !manifest.start_url || !manifest.icons?.length) throw new Error("PWA manifest is incomplete");

const { MAPS, rolePlan } = await import("../game-rules.js");
const { RUNNER_SKILLS, TAGGER_SKILLS, PAINTS, PRODUCTS } = await import("../catalog.js");
if (RUNNER_SKILLS.length < 20 || TAGGER_SKILLS.length < 20 || PAINTS.length < 40) throw new Error("Shop catalog minimums are not met");
if (new Set(PRODUCTS.map((product) => product.id)).size !== PRODUCTS.length) throw new Error("Shop product ids must be unique");
for (const product of PRODUCTS) if (!product.name || !product.description || !Number.isFinite(product.price) || product.price <= 0) throw new Error(`Invalid shop product: ${product.id}`);
for (const paint of PAINTS) if (!paint.colors?.length || !["neon", "gradient", "rainbow", "sparkle"].includes(paint.style)) throw new Error(`Invalid paint product: ${paint.id}`);
const handledEffects = new Set([...game.matchAll(/case "([^"]+)"/g)].map((match) => match[1]));
const missingEffects = [...new Set([...RUNNER_SKILLS, ...TAGGER_SKILLS].map((skill) => skill.effect))].filter((effect) => !handledEffects.has(effect));
if (missingEffects.length) throw new Error(`Unimplemented skill effects: ${missingEffects.join(", ")}`);
for (const map of Object.values(MAPS)) for (let humans = 1; humans <= map.capacity; humans += 1) {
  const plan = rolePlan(map, humans);
  if (plan.humanTaggers < 1 || plan.humanTaggers + plan.aiTaggers !== map.taggers || plan.humans + plan.ai !== map.capacity || plan.runners < 1) throw new Error(`Invalid role plan for ${map.id} with ${humans} humans`);
}

console.log(`Static checks passed: ${requiredFiles.length} deploy files, ${PRODUCTS.length} shop products, ${htmlIds.size} DOM ids, valid JavaScript and manifest.`);
