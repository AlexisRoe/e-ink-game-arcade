import type { Building, HeroKind, Level, Master, Shape } from "./dungeon.constants";
import type { Group } from "./dungeon.types";

/** What has to be true until the last wave is beaten, besides surviving. */
export type Goal = "survive" | "chests" | "life";

/** A ready-made dungeon with rules of its own. */
export interface Scenario {
  /** Name in the settings and in the history. */
  readonly title: string;
  /** What it teaches, shown until the gate opens. */
  readonly idea: string;
  /** What must not be lost. */
  readonly goal: Goal;
  /** Most buildings that can stand at the same time; any number without it. */
  readonly most?: number;
  /** Health of the heroes, and on `hard` a gate that is locked during a wave. */
  readonly level: Level;
  /** Who the player is. */
  readonly master: Master;
  /** Gold at the start. */
  readonly gold: number;
  /** Shape of the way. */
  readonly shape: Shape;
  /** What can be built. */
  readonly allowed: readonly Building[];
  /**
   * The mountain: `#` rock, `.` floor, `G` granite, `$` a vein, `E` entrance, `T` treasure, `M`
   * throne, and hidden in the rock `x` an old trap, `s` a scroll, `v` a voucher.
   */
  readonly map: readonly string[];
  /** Who comes, wave by wave. */
  readonly waves: readonly (readonly Group[])[];
}

/** So many heroes of a kind. */
const of = (count: number, kind: HeroKind, strength = 1): Group => ({ kind, count, strength });

/** All scenarios by the id under which they are stored, from the easiest to the hardest. */
export const SCENARIOS: Readonly<Record<string, Scenario>> = {
  "first-night": {
    title: "First Night",
    idea: "Heroes that fight a minion stand still. Let them stand on spikes, in reach of a crossbow.",
    goal: "survive",
    level: "easy",
    master: "classic",
    gold: 30,
    shape: "corridor",
    allowed: ["spikes", "crossbow", "goblin", "orc"],
    map: [
      "####G#######$#",
      "#$############",
      "E......#######",
      "######.###G###",
      "##G###.#######",
      "######.####$##",
      "######......TM",
      "###$##########",
      "#########G####",
      "##############",
    ],
    waves: [
      [of(3, "warrior")],
      [of(5, "warrior")],
      [of(1, "knight"), of(4, "warrior")],
      [of(6, "thief")],
      [of(2, "knight"), of(2, "cleric"), of(6, "warrior")],
    ],
  },
  "long-hall": {
    title: "The Long Hall",
    idea: "A ballista hits everybody in a straight line. Put it at the end of the hall, and a door in its way.",
    goal: "chests",
    level: "easy",
    master: "classic",
    gold: 26,
    shape: "corridor",
    allowed: ["ballista", "door", "tar", "spikes"],
    map: [
      "#######G######",
      "##$###########",
      "##########G###",
      "E...........##",
      "###########.##",
      "##G########.$#",
      "###########.##",
      "####$######.TM",
      "########G#####",
      "##############",
    ],
    waves: [
      [of(6, "warrior")],
      [of(12, "warrior", 0.8)],
      [of(10, "thief")],
      [of(3, "cleric"), of(18, "warrior", 0.8)],
      [of(18, "thief"), of(6, "warrior")],
      [of(4, "knight"), of(4, "cleric"), of(22, "warrior", 0.8)],
    ],
  },
  "buried-gifts": {
    title: "Buried Gifts",
    idea: "You are poor, but the rock is not. Dig out what you see in it. A voucher pays for your dearest building.",
    goal: "survive",
    level: "normal",
    master: "classic",
    gold: 13,
    shape: "corridor",
    allowed: ["spikes", "crossbow", "goblin", "orc", "wizard", "mine"],
    map: [
      "#####$########",
      "#x#######v####",
      "##############",
      "#$############",
      "E.......######",
      "#######.######",
      "##$####.....TM",
      "########$#####",
      "####G#########",
      "###s#####G####",
    ],
    waves: [
      [of(3, "warrior")],
      [of(5, "warrior")],
      [of(6, "thief")],
      [of(2, "knight"), of(4, "warrior")],
      [of(14, "warrior", 0.9)],
      [of(4, "knight"), of(3, "cleric"), of(8, "warrior")],
    ],
  },
  "smoke-and-steel": {
    title: "Smoke and Steel",
    idea: "No minion wants to work here. A workshop makes the traps around it stronger, and a flame vent burns all beside it.",
    goal: "life",
    level: "normal",
    master: "classic",
    gold: 40,
    shape: "corridor",
    allowed: ["spikes", "tar", "crossbow", "vent", "workshop"],
    map: [
      "###$#######G##",
      "E....#########",
      "####.####$####",
      "##G#.#########",
      "####.....#####",
      "########.#####",
      "#$######.##G##",
      "########....TM",
      "###G##########",
      "########$#####",
    ],
    waves: [
      [of(4, "warrior")],
      [of(2, "knight")],
      [of(12, "warrior")],
      [of(4, "knight"), of(2, "cleric")],
      [of(12, "thief"), of(3, "knight")],
      [of(1, "champion")],
      [of(6, "knight"), of(4, "cleric"), of(10, "warrior")],
    ],
  },
  "open-cavern": {
    title: "The Open Cavern",
    idea: "Heroes take the shortest way. Fill floor to make it long, and let trapdoors send them back to the start.",
    goal: "chests",
    most: 6,
    level: "normal",
    master: "classic",
    gold: 44,
    shape: "cavern",
    allowed: ["crossbow", "trapdoor", "door", "tar"],
    map: [
      "######G#######",
      "##$#########$#",
      "##........####",
      "E..#.#.#..####",
      "##........##G#",
      "##.#.#.#..####",
      "##..........TM",
      "#G########$###",
      "####$#########",
      "##############",
    ],
    waves: [
      [of(5, "warrior")],
      [of(9, "warrior")],
      [of(12, "thief")],
      [of(20, "warrior")],
      [of(5, "knight"), of(3, "cleric"), of(10, "warrior")],
      [of(26, "thief")],
      [of(10, "paladin"), of(4, "cleric"), of(17, "warrior")],
    ],
  },
  "two-roads": {
    title: "Two Roads",
    idea: "You find few workers. Fill one road, so that everybody takes the other one, and improve what stands there.",
    goal: "survive",
    most: 7,
    level: "normal",
    master: "warlord",
    gold: 40,
    shape: "fork",
    allowed: ["spikes", "tar", "crossbow", "ballista", "goblin", "wizard", "kitchen", "arena"],
    map: [
      "##$#####G#####",
      "###..........T",
      "###.######.###",
      "###.##$###.###",
      "E...######.###",
      "###.###G##.##$",
      "###.######.###",
      "###.######.###",
      "###..........M",
      "#G####$#######",
    ],
    waves: [
      [of(5, "warrior")],
      [of(2, "knight")],
      [of(8, "thief"), of(3, "warrior")],
      [of(4, "knight"), of(2, "cleric"), of(5, "warrior")],
      [of(1, "champion"), of(5, "warrior")],
      [of(20, "warrior", 0.8)],
      [of(5, "paladin"), of(3, "cleric"), of(9, "warrior")],
      [of(1, "golem", 1.8), of(4, "knight"), of(4, "cleric"), of(8, "warrior")],
    ],
  },
  "bone-choir": {
    title: "The Bone Choir",
    idea: "You are the Necromancer. A bomber wants to fall, a crypt brings it back, and an altar turns minions into lightning.",
    goal: "survive",
    level: "normal",
    master: "necromancer",
    gold: 40,
    shape: "corridor",
    allowed: ["goblin", "imp", "necromancer", "bomber", "crypt", "altar", "tar"],
    map: [
      "#####$####G###",
      "E...##########",
      "###.####$#####",
      "###.....######",
      "#G#####.######",
      "#######.##$###",
      "##$####.######",
      "#######.....TM",
      "####G#########",
      "###########$##",
    ],
    waves: [
      [of(5, "warrior")],
      [of(7, "warrior")],
      [of(2, "knight"), of(3, "warrior")],
      [of(9, "thief")],
      [of(3, "paladin"), of(2, "cleric"), of(5, "warrior")],
      [of(18, "warrior", 0.7)],
      [of(1, "champion"), of(6, "warrior")],
      [of(1, "king"), of(3, "paladin"), of(3, "cleric"), of(8, "warrior")],
    ],
  },
  "kings-visit": {
    title: "The King's Visit",
    idea: "All your tools for two bosses. A prison turns fallen heroes into gold, hard hits break the golem, and wide ones the king's guards.",
    goal: "chests",
    level: "hard",
    master: "classic",
    gold: 44,
    shape: "corridor",
    allowed: [
      "spikes",
      "tar",
      "crossbow",
      "ballista",
      "vent",
      "trapdoor",
      "door",
      "goblin",
      "orc",
      "wizard",
      "bomber",
      "kitchen",
      "arena",
      "crypt",
      "prison",
    ],
    map: [
      "####G####$####",
      "E........#####",
      "########.##G##",
      "#$######.#####",
      "##.......#####",
      "##.######$####",
      "##.####G######",
      "##..........TM",
      "#####$########",
      "#G#######s####",
    ],
    waves: [
      [of(5, "warrior")],
      [of(6, "thief")],
      [of(3, "knight"), of(2, "cleric")],
      [of(16, "warrior", 0.8)],
      [of(1, "golem"), of(6, "warrior")],
      [of(5, "paladin"), of(3, "cleric"), of(7, "warrior")],
      [of(2, "champion"), of(6, "warrior")],
      [of(18, "thief"), of(8, "warrior")],
      [of(1, "king", 2), of(6, "knight"), of(5, "cleric"), of(14, "warrior")],
    ],
  },
};
