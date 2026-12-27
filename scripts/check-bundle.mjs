// Checks the production build in dist/ (ADR 0002): no game code is loaded with the arcade,
// and every script and style is stored by the service worker for offline play.
// Usage: node scripts/check-bundle.mjs
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

const DIST = "dist";
const ASSETS = join(DIST, "assets");
/** Imports that are loaded together with a file; `import("…")` is not one of them. */
const STATIC_IMPORT = /(?:\bfrom|\bimport)\s*["'`]\.\/([^"'`]+\.js)["'`]/g;

const games = readdirSync("src/games", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const files = readdirSync(ASSETS).filter((file) => /\.(js|css)$/.test(file));
const html = readFileSync(join(DIST, "index.html"), "utf8");
const worker = readFileSync(join(DIST, "sw.js"), "utf8");
const problems = [];

/** Files loaded at the start: everything named in the page and what that imports statically. */
const eager = new Set();
const queue = [...html.matchAll(/(?:src|href)="\/assets\/([^"]+)"/g)].map(([, file]) => file);

for (let file = queue.pop(); file; file = queue.pop()) {
  if (eager.has(file)) continue;

  eager.add(file);

  if (file.endsWith(".js")) {
    const code = readFileSync(join(ASSETS, file), "utf8");
    queue.push(...[...code.matchAll(STATIC_IMPORT)].map(([, name]) => basename(name)));
  }
}

if (![...eager].some((file) => file.endsWith(".js"))) problems.push("no entry script found");

for (const game of games) {
  const chunk = files.find((file) => file.startsWith(`${game}.game-`) && file.endsWith(".js"));

  if (!chunk) problems.push(`${game} has no file of its own`);
}

for (const file of eager) {
  if (games.some((game) => file.startsWith(`${game}.`) || file.startsWith(`${game}-`))) {
    problems.push(`${file} is loaded with the arcade`);
  }
}

for (const file of files) {
  if (!worker.includes(`assets/${file}`)) problems.push(`${file} is not stored for offline play`);
}

if (problems.length > 0) {
  console.error(`Bundle check failed:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}

console.log(`Bundle check passed: ${games.length} games, none of them loaded with the arcade.`);
