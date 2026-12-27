// Plays many rounds of Dungeon Master with simple plans and prints how they ended (ADR 0012, 0017).
// Usage: npm run balance -- [--level normal] [--length 12] [--shape corridor] [--master classic]
//          [--plan simple+wizard] [--from 2] [--rounds 100] [--waves 40] [--workers 4]
// --level   easy, normal, hard, or several with commas (all three without it)
// --plan    "simple" is the plan of the game; else building kinds with commas ("wizard", "spikes,orc").
//           "mixed" weighs all buildings against each other like a good player; "mixed-wizard" does
//           without wizards. "simple" only uses spikes, crossbows and orcs.
//           "+kind" adds one building of a kind, bought first ("simple+mine+mine"). Several plans: spaces.
// --from    waves to beat before the first "+kind" is bought
// --gate    closes the gate behind every hero, where the level allows it
// --seed    first number of the rounds, to measure with other ones than those used for tuning
// Every plan uses lightning, prisoners and altars, and closes a branch in a fork.
// --waves   where a round without end stops
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { createServer } from "vite";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
/** At most half of the processors, so that the computer stays usable. */
const MOST_WORKERS = Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2)));
/** The waves before the last one, in which a round of twelve can get flat (ADR 0015). */
const LATE = { from: 7, to: 11 };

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
    const { simulate } = await load("/src/test/dungeon-balance.utils.ts");

    for (const { job, setup, plan, waves, from, to } of workerData) {
      parentPort.postMessage({ job, reports: simulate(setup, plan, waves, from, to) });
    }
  });
}

/** Reads a plan such as "simple+mine". */
function planOf(text, extrasFrom, isCareful, buildings) {
  const [head, ...extras] = text.split("+");
  const [first, ...without] = head.split("-");
  const isNamed = first === "simple" || first === "mixed";
  const kinds = isNamed ? first : first.split(",");
  const unknown = [...(isNamed ? [] : kinds), ...without, ...extras].filter(
    (kind) => !buildings.includes(kind),
  );

  if (unknown.length > 0) throw new Error(`Unknown building: ${unknown.join(", ")}`);

  return { kinds, without, extras, extrasFrom, isCareful };
}

/** Checks a choice against the ones the game knows. */
function oneOf(name, value, known) {
  if (!known.includes(value)) throw new Error(`--${name} must be one of: ${known.join(", ")}`);

  return value;
}

/** Prints one row per wave: rounds that lost something, that ended, and the steps. */
function print({ title, reports }) {
  const percent = (count, all = reports.length) => `${Math.round((100 * count) / all)} %`;
  const won = reports.filter(({ isWon }) => isWon).length;
  const clean = reports.filter(
    ({ isWon, waves }) => isWon && waves.every(({ losses }) => losses <= 0),
  ).length;
  const beaten = reports.map((report) => report.beaten).toSorted((a, b) => a - b);
  const stalls = reports.reduce((sum, report) => sum + report.stalls, 0);
  const count = Math.max(...reports.map(({ waves }) => waves.length));

  console.log(`\n${title}`);
  console.log(
    `  ${reports.length} rounds: won ${won} (${percent(won)}), without any loss ${clean} (${percent(clean)}), ` +
      `waves beaten: median ${beaten[Math.floor(beaten.length / 2)]}, stalled waves: ${stalls}`,
  );
  const spent = {};

  for (const report of reports) {
    for (const [kind, gold] of Object.entries(report.spent))
      spent[kind] = (spent[kind] ?? 0) + gold;
  }

  const all = Object.values(spent).reduce((sum, gold) => sum + gold, 0);
  const shares = Object.entries(spent)
    .toSorted(([, a], [, b]) => b - a)
    .map(([kind, gold]) => `${kind} ${percent(gold, all)}`);
  console.log(`  gold in buildings at the end: ${shares.join(", ")}`);
  const late = reports.filter(({ waves }) => waves.length > LATE.from);
  const lateHurt = late.filter(({ waves }) =>
    waves.slice(LATE.from, LATE.to).some(({ losses }) => losses > 0),
  ).length;

  if (late.length > 0) {
    console.log(
      `  waves ${LATE.from + 1} to ${LATE.to}: ${percent(lateHurt, late.length)} of ${late.length} rounds lost something`,
    );
  }

  console.log("  wave  played  lost something  defeated  steps: mean  most");

  for (let wave = 0; wave < count; wave++) {
    const played = reports.filter(({ waves }) => waves.length > wave);
    const steps = played.map(({ waves }) => waves[wave].steps);
    const hurt = played.filter(({ waves }) => waves[wave].losses > 0).length;
    const ended = played.filter(({ isWon, waves }) => !isWon && waves.length === wave + 1).length;
    const mean = steps.reduce((sum, value) => sum + value, 0) / steps.length;

    console.log(
      [
        `  ${wave + 1}`.padEnd(6),
        `${played.length}`.padStart(8),
        percent(hurt, played.length).padStart(16),
        `${ended}`.padStart(10),
        mean.toFixed(1).padStart(13),
        `${Math.max(...steps)}`.padStart(6),
      ].join(""),
    );
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      level: { type: "string", default: "easy,normal,hard" },
      length: { type: "string", default: "12" },
      shape: { type: "string", default: "corridor" },
      master: { type: "string", default: "classic" },
      plan: { type: "string", default: "simple" },
      from: { type: "string", default: "0" },
      rounds: { type: "string", default: "100" },
      waves: { type: "string", default: "40" },
      gate: { type: "boolean", default: false },
      seed: { type: "string", default: "0" },
      workers: { type: "string", default: `${MOST_WORKERS}` },
    },
  });
  const known = await withModules((load) => load("/src/games/dungeon-master/dungeon.constants.ts"));
  const number = (name) => {
    const value = Number(values[name]);

    if (!Number.isInteger(value) || value < 0) throw new Error(`--${name} must be a number`);

    return value;
  };
  const rounds = Math.max(1, number("rounds"));
  const waves = Math.max(1, number("waves"));
  const workers = Math.min(Math.max(1, number("workers")), MOST_WORKERS);
  const choice = {
    length: oneOf("length", values.length, known.LENGTHS),
    shape: oneOf("shape", values.shape, known.SHAPES),
    master: oneOf("master", values.master, known.MASTERS),
  };
  const jobs = values.plan.split(" ").flatMap((plan) =>
    values.level.split(",").map((level) => ({
      title: [plan, level, ...Object.values(choice)].join(" · "),
      setup: { level: oneOf("level", level, Object.keys(known.LEVELS)), ...choice },
      plan: planOf(plan, number("from"), values.gate, known.BUILDINGS),
      waves,
      reports: [],
    })),
  );
  const started = performance.now();

  await Promise.all(
    Array.from({ length: workers }, (_, worker) => {
      const cut = (part) => Math.floor((rounds * part) / workers);
      const data = jobs.map(({ setup, plan }, job) => ({
        job,
        setup,
        plan,
        waves,
        from: number("seed") + cut(worker),
        to: number("seed") + cut(worker + 1),
      }));

      return new Promise((resolve, reject) => {
        const thread = new Worker(fileURLToPath(import.meta.url), { workerData: data });
        thread.on("message", ({ job, reports }) => jobs[job].reports.push(...reports));
        thread.on("error", reject);
        thread.on("exit", resolve);
      });
    }),
  );

  for (const job of jobs) print(job);

  console.log(
    `\nSample: ${rounds} rounds per block, ${workers} workers, ${((performance.now() - started) / 1000).toFixed(1)} s.` +
      ` With ${rounds} rounds a share is only exact to about ± ${Math.ceil(100 / Math.sqrt(rounds))} points.`,
  );
}
