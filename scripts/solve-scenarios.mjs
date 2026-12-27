// Searches winning actions for the scenarios of Dungeon Master with many random plans (ADR 0018).
// Usage: npm run scenarios -- [--plans 300] [--only two-roads] [--write]
// --write  stores the solutions that the tests replay, in src/test/dungeon-solutions.json
// Run it again after a change of the rules or numbers. Without a solution, make the scenario easier.
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { createServer } from "vite";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const FILE = `${ROOT}src/test/dungeon-solutions.json`;
/** At most half of the processors, so that the computer stays usable. */
const MOST_WORKERS = Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2)));

/** Loads game code through Vite. */
async function withModules(use) {
  const server = await createServer({
    root: ROOT,
    configFile: false,
    logLevel: "error",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true },
    resolve: { alias: { "@": `${ROOT}src` } },
  });

  try {
    return await use((path) => server.ssrLoadModule(path));
  } finally {
    await server.close();
  }
}

if (isMainThread) await main();
else {
  await withModules(async (load) => {
    const { explore } = await load("/src/test/dungeon-scenario-solver.utils.ts");
    parentPort.on("message", (id) => {
      if (id === null) parentPort.close();
      else parentPort.postMessage(explore(id, workerData));
    });
    parentPort.postMessage(null);
    await new Promise((resolve) => parentPort.once("close", resolve));
  });
}

async function main() {
  const { values } = parseArgs({
    options: {
      plans: { type: "string", default: "300" },
      only: { type: "string" },
      write: { type: "boolean", default: false },
    },
  });
  const plans = Number(values.plans);

  if (!Number.isInteger(plans) || plans < 1) throw new Error("--plans must be a number");

  const { SCENARIOS } = await withModules((load) =>
    load("/src/games/dungeon-master/dungeon-scenarios.constants.ts"),
  );
  const all = Object.keys(SCENARIOS);
  const ids = values.only ? values.only.split(",") : all;
  const waiting = [...ids];
  const reports = [];

  await Promise.all(
    Array.from(
      { length: Math.min(MOST_WORKERS, ids.length) },
      () =>
        new Promise((resolve, reject) => {
          const thread = new Worker(fileURLToPath(import.meta.url), { workerData: plans });
          thread.on("message", (report) => {
            if (report) reports.push(report);

            thread.postMessage(waiting.shift() ?? null);
          });
          thread.on("error", reject);
          thread.on("exit", resolve);
        }),
    ),
  );

  console.log("scenario          waves  median  simple plan  with the idea  without it  solution");

  for (const id of ids) {
    const { isSimple, withIdea, without, median, solution } = reports.find(
      (report) => report.id === id,
    );
    const share = ([won, played]) => `${won}/${played}`;
    console.log(
      [
        id.padEnd(17),
        `${SCENARIOS[id].waves.length}`.padStart(6),
        `${median}`.padStart(8),
        (isSimple ? "wins" : "loses").padStart(13),
        share(withIdea).padStart(15),
        share(without).padStart(12),
        (solution ? "found" : "NONE").padStart(10),
      ].join(""),
    );
  }

  const missing = reports.filter(({ solution }) => !solution).map(({ id }) => id);

  if (missing.length > 0) {
    console.error(`No solution for: ${missing.join(", ")}`);
    process.exitCode = 1;
  }

  if (values.write) {
    const stored = JSON.parse(readFileSync(FILE, "utf8"));
    const found = Object.fromEntries(
      reports.filter(({ solution }) => solution).map(({ id, solution }) => [id, solution]),
    );
    const next = Object.fromEntries(
      all.flatMap((id) => ((found[id] ?? stored[id]) ? [[id, found[id] ?? stored[id]]] : [])),
    );
    writeFileSync(FILE, `${JSON.stringify(next, null, 2)}\n`);
    console.log("Solutions written.");
  }
}
